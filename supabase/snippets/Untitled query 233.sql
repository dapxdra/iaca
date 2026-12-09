-- ============================================================================
-- IACA — Estados de visados y subproyectos, y entero bancario del proyecto
-- ============================================================================
-- Qué hace esta migración:
--   1. `tramite_en_curso(estado)`: única definición en la base de qué estados
--      de trámite siguen en curso (alertan y bloquean). Antes la lista estaba
--      repetida en triggers y vistas. Debe coincidir con
--      TRAMITE_ESTADOS_EN_CURSO (src/lib/proyecto-flujo.ts).
--        Principales: Pendiente, Sellado CFIA, Calificación RN, Público y
--        Defectuoso.  Visados: Pendiente, Enviado, Rechazado (se corrige y se
--        vuelve a enviar, como Público y Defectuoso).
--   2. Cada tipo usa sus estados: un visado solo Pendiente/Enviado/Aprobado/
--      Rechazado; un principal, los de CFIA/Registro Nacional (constraint).
--      Umbral de "sin movimiento" para Enviado y Rechazado (30 días, como el
--      resto; lo edita un admin en /notificaciones).
--   3. Subproyecto: nuevo flujo Pendiente → Enviado APT → Público e Inscrito
--      (final, reemplaza a Cerrado) o Público y Defectuoso (se corrige y se
--      vuelve a enviar), y Cancelado. Datos existentes:
--        Trámite → Pendiente · Carga APT, Minutas, Preparación → Enviado APT ·
--        Cerrado → Público e Inscrito · Cancelado → Cancelado.
--      Se cuenta una corrección al caer en Público y Defectuoso o al volver a
--      Pendiente. Mantenimiento, Apelación y Visado (segundo plano) siguen igual.
--   4. Alertas de subproyecto: duración esperada para Pendiente, Enviado APT y
--      Público y Defectuoso (claves `sub_*`, para no confundirlas con estados
--      del proyecto en vw_proyectos_sin_movimiento). Enviado APT hereda los
--      días de "Carga APT y Minutas"; Preparación y Carga APT/Minutas se quitan.
--   5. Proyecto: `entero_pagado` — si ya se pagó el entero bancario. Se marca
--      desde Dibujo; un trigger sella cuándo y quién.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Qué estados de trámite están en curso
-- ----------------------------------------------------------------------------
create or replace function public.tramite_en_curso(e public.tramite_estado)
returns boolean language sql immutable set search_path = '' as $$
  select e in (
    'pendiente', 'sellado_cfia', 'calificacion_rn', 'publico_defectuoso',
    'enviado', 'rechazado'
  )
$$;

-- ----------------------------------------------------------------------------
-- 2. Estados por tipo de trámite y umbrales de los nuevos
-- ----------------------------------------------------------------------------
-- Visados creados con 0017_... usaban los estados de los principales. Se
-- llevan al equivalente: en revisión → Enviado; aprobado/inscrito → Aprobado;
-- defectuoso/cancelado → Rechazado (sigue en curso: alguien lo revisa).
update public.tramites_gubernamentales
set estado = case
    when estado in ('sellado_cfia', 'calificacion_rn') then 'enviado'
    when estado in ('publico_inscrito', 'publico_aprobado') then 'aprobado'
    else 'rechazado'
  end::public.tramite_estado
where left(tipo_tramite::text, 7) = 'visado_'
  and estado not in ('pendiente', 'enviado', 'aprobado', 'rechazado');

alter table public.tramites_gubernamentales
  add constraint chk_tramite_estado_por_tipo check (
    case when left(tipo_tramite::text, 7) = 'visado_'
      then estado in ('pendiente', 'enviado', 'aprobado', 'rechazado')
      else estado in (
        'pendiente', 'sellado_cfia', 'calificacion_rn', 'publico_defectuoso',
        'publico_inscrito', 'publico_aprobado', 'publico_cancelado'
      )
    end
  );

-- Una fila por estado en curso (0010_... las limitaba a los 4 de entonces).
alter table public.alertas_tramite_umbral drop constraint alertas_tramite_umbral_estado_check;
alter table public.alertas_tramite_umbral
  add constraint alertas_tramite_umbral_estado_check check (public.tramite_en_curso(estado));

insert into public.alertas_tramite_umbral (estado, dias) values
  ('enviado', 30),
  ('rechazado', 30)
on conflict (estado) do nothing;

-- Mismas columnas que en 0013_...; solo cambia qué cuenta como en curso.
create or replace view public.vw_tramites_sin_revision
  with (security_invoker = true) as
select
  x.*,
  u.dias as umbral_dias,
  x.dias_sin_revision >= u.dias as supera_umbral
from (
  select
    t.id,
    t.proyecto_id,
    t.entidad,
    t.tipo_tramite,
    t.numero_expediente,
    t.estado,
    t.fecha_envio,
    t.fecha_ultima_revision,
    t.responsable_id,
    p.responsable_id as proyecto_responsable_id,
    p.codigo as proyecto_codigo,
    p.nombre as proyecto_nombre,
    current_date - coalesce(
      greatest(t.fecha_ultima_revision, t.fecha_envio, t.estado_cambiado_at::date),
      t.created_at::date
    ) as dias_sin_revision
  from public.tramites_gubernamentales t
  join public.proyectos p on p.id = t.proyecto_id
  where public.tramite_en_curso(t.estado)
) x
left join public.alertas_tramite_umbral u on u.estado = x.estado;

-- ----------------------------------------------------------------------------
-- 3. Estados del subproyecto
-- ----------------------------------------------------------------------------
-- Dependen de la columna `estado`: se recrean abajo.
drop view public.vw_subproyectos_demorados;
drop trigger trg_subproyectos_correcciones on public.subproyectos;

create type public.subproyecto_estado_v2 as enum (
  'pendiente', 'enviado_apt', 'publico_defectuoso', 'publico_inscrito', 'cancelado'
);

alter table public.subproyectos alter column estado drop default;
alter table public.subproyectos
  alter column estado type public.subproyecto_estado_v2 using (
    case estado::text
      when 'tramite'     then 'pendiente'
      when 'carga_apt'   then 'enviado_apt'
      when 'minutas'     then 'enviado_apt'
      when 'preparacion' then 'enviado_apt'
      when 'cerrado'     then 'publico_inscrito'
      else 'cancelado'
    end
  )::public.subproyecto_estado_v2;
alter table public.subproyectos alter column estado set default 'pendiente';

drop type public.subproyecto_estado;
alter type public.subproyecto_estado_v2 rename to subproyecto_estado;

create or replace function public.contar_correccion_subproyecto()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Un plano defectuoso o un retroceso a Pendiente = una corrección. Volver
  -- de Público y Defectuoso a Enviado APT es el reingreso: ya se contó.
  if new.estado is distinct from old.estado
     and (new.estado = 'publico_defectuoso'
          or (new.estado = 'pendiente' and old.estado in ('enviado_apt', 'publico_defectuoso'))) then
    new.correcciones := old.correcciones + 1;
  end if;
  return new;
end;
$$;

create trigger trg_subproyectos_correcciones before update of estado on public.subproyectos
  for each row execute function public.contar_correccion_subproyecto();

-- Público e Inscrito es el cierre del subproyecto: exige sus trámites terminados.
create or replace function public.check_cierre_subproyecto()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.estado = 'publico_inscrito' and old.estado is distinct from 'publico_inscrito' then
    if exists (
      select 1 from public.tramites_gubernamentales t
      where t.subproyecto_id = new.id and public.tramite_en_curso(t.estado)
    ) then
      raise exception 'No se puede pasar a Público e Inscrito: el subproyecto tiene trámites en curso.';
    end if;
  end if;
  return new;
end;
$$;

-- Igual que en 0017_..., con la lista única de en curso y el nuevo final del subproyecto.
create or replace function public.check_cierre_proyecto()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.estado = 'cerrado' and old.estado is distinct from 'cerrado')
     or (new.estado = 'entrega' and old.estado = 'tramite') then
    if exists (
      select 1 from public.tramites_gubernamentales t
      where t.proyecto_id = new.id and public.tramite_en_curso(t.estado)
    ) then
      raise exception 'No se puede pasar a %: el proyecto tiene trámites en curso.', new.estado;
    end if;
    if exists (
      select 1 from public.subproyectos s
      where s.proyecto_id = new.id
        and s.estado not in ('publico_inscrito', 'cancelado')
    ) then
      raise exception 'No se puede pasar a %: el proyecto tiene subproyectos sin terminar.', new.estado;
    end if;
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Duración esperada de los estados del subproyecto
-- ----------------------------------------------------------------------------
alter table public.alertas_estado_umbral drop constraint alertas_estado_umbral_clave_check;

insert into public.alertas_estado_umbral (clave, dias) values
  ('sub_pendiente', 7),
  ('sub_enviado_apt',
   coalesce((select dias from public.alertas_estado_umbral where clave = 'apt_minutas'), 10)),
  ('sub_publico_defectuoso', 10)
on conflict (clave) do nothing;

delete from public.alertas_estado_umbral where clave in ('preparacion', 'apt_minutas');

alter table public.alertas_estado_umbral
  add constraint alertas_estado_umbral_clave_check check (clave in (
    'sub_pendiente', 'sub_enviado_apt', 'sub_publico_defectuoso',
    'visado', 'mantenimiento', 'dibujo'
  ));

-- Una fila por subproyecto en curso y estado con duración esperada: el
-- principal y cada secundario marcado. Mismas columnas que en 0014_...
create view public.vw_subproyectos_demorados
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
  union all
  select
    s.id,
    s.proyecto_id,
    s.nombre,
    e.key,
    e.key,
    current_date - e.value::timestamptz::date
  from public.subproyectos s
  cross join lateral jsonb_each_text(s.estados_secundarios_desde) as e
  where s.estado not in ('publico_inscrito', 'cancelado')
) x
join public.alertas_estado_umbral u on u.clave = x.clave
join public.proyectos p on p.id = x.proyecto_id;

-- ----------------------------------------------------------------------------
-- 5. Entero bancario
-- ----------------------------------------------------------------------------
alter table public.proyectos
  add column if not exists entero_pagado boolean not null default false,
  add column if not exists entero_pagado_at timestamptz,
  add column if not exists entero_pagado_por uuid references public.profiles (id);

-- Sella cuándo y quién lo marcó; desmarcarlo limpia ambos. Las dos columnas
-- no se pueden escribir a mano.
create or replace function public.stamp_entero_pagado()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.entero_pagado is distinct from old.entero_pagado then
    new.entero_pagado_at := case when new.entero_pagado then now() end;
    new.entero_pagado_por := case when new.entero_pagado then auth.uid() end;
  else
    new.entero_pagado_at := old.entero_pagado_at;
    new.entero_pagado_por := old.entero_pagado_por;
  end if;
  return new;
end;
$$;

create trigger trg_proyectos_entero_pagado before insert or update on public.proyectos
  for each row execute function public.stamp_entero_pagado();
