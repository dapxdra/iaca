-- ============================================================================
-- IACA — Estado "Trámite" del proyecto, visados y sub-trámites
-- ============================================================================
-- Qué hace esta migración:
--   1. Proyecto: nuevo estado `tramite` entre Dibujo y Entrega. El orden del
--      flujo lo define ESTADO_FLOW (src/lib/proyecto-flujo.ts), no el enum.
--   2. La compuerta pasa de Georeferencia → Dibujo a Trámite → Entrega: para
--      entregar, el proyecto no puede tener subproyectos abiertos ni trámites
--      en curso (el cierre lo sigue exigiendo igual). Georeferencia → Dibujo
--      queda libre: los trámites se hacen después del dibujo.
--   3. Tipos de trámite nuevos: los visados (municipal, INVU, MOPT, AyA/ASADA
--      y otro). Se usan sobre todo como sub-trámites.
--   4. Sub-trámites: `tramite_padre_id` — un trámite (normalmente un visado)
--      que se necesita para otro. Un solo nivel: un sub-trámite no tiene
--      hijos. Es del mismo proyecto y subproyecto que su padre (trigger).
--      El padre no se bloquea mientras sus visados están en curso: la app solo
--      avisa, porque el orden real de los visados varía por caso. Cada
--      sub-trámite cuenta como un trámite más para las alertas y el cierre.
--      `on delete set null`: borrar el padre no borra los visados, que quedan
--      como trámites sueltos (los datos del trámite valen más que el vínculo).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Estado del proyecto
-- ----------------------------------------------------------------------------
alter type public.proyecto_estado add value if not exists 'tramite' after 'dibujo';

-- ----------------------------------------------------------------------------
-- 2. Compuerta Trámite → Entrega (reemplaza a la de Georeferencia de 0013_...)
-- ----------------------------------------------------------------------------
-- plpgsql resuelve 'tramite' al ejecutar, no al crear: no choca con el
-- `add value` de arriba aunque corra en la misma transacción.
create or replace function public.check_cierre_proyecto()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.estado = 'cerrado' and old.estado is distinct from 'cerrado')
     or (new.estado = 'entrega' and old.estado = 'tramite') then
    if exists (
      select 1 from public.tramites_gubernamentales t
      where t.proyecto_id = new.id
        and t.estado in ('pendiente', 'sellado_cfia', 'calificacion_rn', 'publico_defectuoso')
    ) then
      raise exception 'No se puede pasar a %: el proyecto tiene trámites en curso.', new.estado;
    end if;
    if exists (
      select 1 from public.subproyectos s
      where s.proyecto_id = new.id
        and s.estado not in ('cerrado', 'cancelado')
    ) then
      raise exception 'No se puede pasar a %: el proyecto tiene subproyectos sin cerrar.', new.estado;
    end if;
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Visados
-- ----------------------------------------------------------------------------
alter type public.tramite_tipo add value if not exists 'visado_municipal';
alter type public.tramite_tipo add value if not exists 'visado_invu';
alter type public.tramite_tipo add value if not exists 'visado_mopt';
alter type public.tramite_tipo add value if not exists 'visado_aya';
alter type public.tramite_tipo add value if not exists 'visado_otro';

-- ----------------------------------------------------------------------------
-- 4. Sub-trámites
-- ----------------------------------------------------------------------------
alter table public.tramites_gubernamentales
  add column if not exists tramite_padre_id uuid
    references public.tramites_gubernamentales (id) on delete set null;

create index if not exists idx_tramites_padre
  on public.tramites_gubernamentales (tramite_padre_id);

create or replace function public.check_tramite_padre()
returns trigger language plpgsql set search_path = '' as $$
declare
  padre public.tramites_gubernamentales%rowtype;
begin
  if new.tramite_padre_id is null then
    return new;
  end if;
  if new.tramite_padre_id = new.id then
    raise exception 'Un trámite no puede depender de sí mismo.';
  end if;

  select * into padre from public.tramites_gubernamentales where id = new.tramite_padre_id;
  if not found then
    raise exception 'El trámite padre no existe.';
  end if;
  if padre.tramite_padre_id is not null then
    raise exception 'Un sub-trámite no puede tener sub-trámites propios.';
  end if;
  if padre.proyecto_id <> new.proyecto_id
     or padre.subproyecto_id is distinct from new.subproyecto_id then
    raise exception 'El sub-trámite tiene que ser del mismo proyecto y subproyecto que su padre.';
  end if;
  if exists (
    select 1 from public.tramites_gubernamentales h where h.tramite_padre_id = new.id
  ) then
    raise exception 'Este trámite ya tiene sub-trámites: no puede ser sub-trámite de otro.';
  end if;
  return new;
end;
$$;

create trigger trg_tramites_check_padre
  before insert or update of tramite_padre_id, proyecto_id, subproyecto_id
  on public.tramites_gubernamentales
  for each row execute function public.check_tramite_padre();

-- Si se mueve un padre de proyecto o subproyecto, sus visados lo siguen; si no,
-- el trigger de arriba rechazaría el cambio por inconsistente.
create or replace function public.propagar_tramite_padre()
returns trigger language plpgsql set search_path = '' as $$
begin
  update public.tramites_gubernamentales
  set proyecto_id = new.proyecto_id, subproyecto_id = new.subproyecto_id
  where tramite_padre_id = new.id;
  return null;
end;
$$;

create trigger trg_tramites_propagar_padre
  after update of proyecto_id, subproyecto_id on public.tramites_gubernamentales
  for each row
  when (old.proyecto_id is distinct from new.proyecto_id
        or old.subproyecto_id is distinct from new.subproyecto_id)
  execute function public.propagar_tramite_padre();
