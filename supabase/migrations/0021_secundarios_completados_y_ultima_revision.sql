-- ============================================================================
-- IACA — Estados de segundo plano completados y última revisión automática
-- ============================================================================
-- Qué hace esta migración:
--   1. `tramite_estado_secundario(tipo)`: qué estado de segundo plano del
--      subproyecto completa cada tipo de trámite (visados → Visado,
--      Mantenimiento → Mantenimiento, Apelación → Apelación); null para los
--      principales. Los tres usan los estados de un visado (Pendiente →
--      Enviado → Aprobado o Rechazado). Debe coincidir con
--      `estadoSecundarioDeTramite` (src/lib/proyecto-flujo.ts).
--   2. Las casillas de segundo plano pasan a significar "ya se completó"
--      (antes: "está en ese proceso"). Se marcan solas cuando un trámite de
--      ese tipo del subproyecto termina (Aprobado) y no queda otro de ese tipo
--      en curso. Solo marcan: desmarcar sigue siendo manual. Se aplica también
--      a los trámites ya terminados.
--   3. Visado y Mantenimiento ya no tienen alerta de demora: contaría los días
--      desde que se completó. Cada trámite de ese tipo sigue avisando por su
--      cuenta en vw_tramites_sin_revision. `estados_secundarios_desde`
--      (0014_...) queda como la fecha en que se completó.
--   4. `fecha_ultima_revision` deja de escribirse a mano: es la fecha (hora de
--      Costa Rica) del último cambio guardado en el trámite.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tipo de trámite → estado de segundo plano
-- ----------------------------------------------------------------------------
create or replace function public.tramite_estado_secundario(t public.tramite_tipo)
returns public.subproyecto_estado_secundario language sql immutable set search_path = '' as $$
  select case
    when left(t::text, 7) = 'visado_' then 'visado'
    when t::text in ('mantenimiento', 'apelacion') then t::text
  end::public.subproyecto_estado_secundario
$$;

alter table public.tramites_gubernamentales drop constraint chk_tramite_estado_por_tipo;
alter table public.tramites_gubernamentales
  add constraint chk_tramite_estado_por_tipo check (
    case when public.tramite_estado_secundario(tipo_tramite) is not null
      then estado in ('pendiente', 'enviado', 'aprobado', 'rechazado')
      else estado in (
        'pendiente', 'sellado_cfia', 'calificacion_rn', 'publico_defectuoso',
        'publico_inscrito', 'publico_aprobado', 'publico_cancelado'
      )
    end
  );

-- ----------------------------------------------------------------------------
-- 2. Marcar el estado de segundo plano al terminar su trámite
-- ----------------------------------------------------------------------------
create or replace function public.marcar_estado_secundario_completado()
returns trigger language plpgsql set search_path = '' as $$
declare
  secundario public.subproyecto_estado_secundario :=
    public.tramite_estado_secundario(new.tipo_tramite);
begin
  if secundario is null or new.subproyecto_id is null or public.tramite_en_curso(new.estado) then
    return null;
  end if;
  -- Solo cuando el trámite recién termina (o un terminado cambia de tipo o de
  -- subproyecto): guardarlo de nuevo no vuelve a marcar una casilla que
  -- alguien desmarcó a mano.
  if tg_op = 'UPDATE'
     and old.estado = new.estado
     and old.tipo_tramite = new.tipo_tramite
     and old.subproyecto_id is not distinct from new.subproyecto_id then
    return null;
  end if;
  -- Con dos visados, Visado se completa cuando terminan los dos.
  if exists (
    select 1 from public.tramites_gubernamentales t
    where t.subproyecto_id = new.subproyecto_id
      and public.tramite_estado_secundario(t.tipo_tramite) = secundario
      and public.tramite_en_curso(t.estado)
  ) then
    return null;
  end if;

  update public.subproyectos
  set estados_secundarios = array_append(estados_secundarios, secundario)
  where id = new.subproyecto_id
    and not (secundario = any (estados_secundarios));
  return null;
end;
$$;

create trigger trg_tramites_marcar_secundario
  after insert or update of estado, tipo_tramite, subproyecto_id
  on public.tramites_gubernamentales
  for each row execute function public.marcar_estado_secundario_completado();

-- Lo ya terminado. Solo agrega: una casilla marcada antes se conserva.
with completos as (
  select t.subproyecto_id, public.tramite_estado_secundario(t.tipo_tramite) as secundario
  from public.tramites_gubernamentales t
  where t.subproyecto_id is not null
    and public.tramite_estado_secundario(t.tipo_tramite) is not null
  group by 1, 2
  having bool_and(not public.tramite_en_curso(t.estado))
)
update public.subproyectos s
set estados_secundarios = s.estados_secundarios || array(
  select c.secundario from completos c
  where c.subproyecto_id = s.id and not (c.secundario = any (s.estados_secundarios))
)
where exists (
  select 1 from completos c
  where c.subproyecto_id = s.id and not (c.secundario = any (s.estados_secundarios))
);

-- ----------------------------------------------------------------------------
-- 3. Sin alerta de demora para los estados de segundo plano
-- ----------------------------------------------------------------------------
-- Mismas columnas que en 0019_...; solo queda el estado principal.
create or replace view public.vw_subproyectos_demorados
  with (security_invoker = true) as
select
  x.*,
  p.codigo as proyecto_codigo,
  p.responsable_id as proyecto_responsable_id,
  u.dias as umbral_dias,
  x.dias_en_estado >= u.dias as supera_umbral
from (
  select
    s.id,
    s.proyecto_id,
    s.nombre,
    s.estado::text as estado,
    'sub_' || s.estado::text as clave,
    current_date - s.estado_cambiado_at::date as dias_en_estado
  from public.subproyectos s
  where s.estado in ('pendiente', 'enviado_apt', 'publico_defectuoso')
) x
join public.alertas_estado_umbral u on u.clave = x.clave
join public.proyectos p on p.id = x.proyecto_id;

delete from public.alertas_estado_umbral where clave in ('visado', 'mantenimiento');

alter table public.alertas_estado_umbral drop constraint alertas_estado_umbral_clave_check;
alter table public.alertas_estado_umbral
  add constraint alertas_estado_umbral_clave_check check (clave in (
    'sub_pendiente', 'sub_enviado_apt', 'sub_publico_defectuoso', 'dibujo'
  ));

-- ----------------------------------------------------------------------------
-- 4. Última revisión = último cambio guardado
-- ----------------------------------------------------------------------------
-- Guardar sin cambiar nada no cuenta. Las columnas que sellan triggers no son
-- un cambio del usuario. Corre siempre, así la columna no se puede escribir a
-- mano en un update. En un insert se respeta una fecha dada (carga de
-- trámites viejos, seed); la app no la envía.
create or replace function public.stamp_fecha_ultima_revision()
returns trigger language plpgsql set search_path = '' as $$
declare
  hoy constant date := (now() at time zone 'America/Costa_Rica')::date;
  sellos constant text[] := array['updated_at', 'estado_cambiado_at', 'fecha_ultima_revision'];
begin
  if tg_op = 'INSERT' then
    new.fecha_ultima_revision := coalesce(new.fecha_ultima_revision, hoy);
  elsif (to_jsonb(new) - sellos) is distinct from (to_jsonb(old) - sellos) then
    new.fecha_ultima_revision := hoy;
  else
    new.fecha_ultima_revision := old.fecha_ultima_revision;
  end if;
  return new;
end;
$$;

create trigger trg_tramites_ultima_revision
  before insert or update on public.tramites_gubernamentales
  for each row execute function public.stamp_fecha_ultima_revision();
