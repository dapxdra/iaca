-- ============================================================================
-- IACA — Bitácora ligada (opcional) a un evento o indicación del proyecto
-- ============================================================================
-- Qué hace esta migración:
--   1. `bitacora_campo.evento_id` — opcional: qué evento/indicación atiende la
--      entrada (p. ej. "el cliente pidió replantear el lindero norte").
--      FK compuesta (evento_id, proyecto_id): el evento tiene que ser del
--      mismo proyecto que la entrada, lo valide o no la app. Si se borra el
--      evento, la entrada se conserva y solo pierde el vínculo.
--   2. El rol `campo` puede LEER los eventos (antes solo staff): son también
--      las instrucciones para el equipo, y es quien registra la bitácora.
--      Escribir sigue siendo solo de admin/oficina; el cliente no los ve.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Vínculo bitácora → evento
-- ----------------------------------------------------------------------------
alter table public.proyecto_eventos
  add constraint proyecto_eventos_id_proyecto_key unique (id, proyecto_id);

alter table public.bitacora_campo add column evento_id uuid;

-- MATCH SIMPLE (por defecto): con evento_id nulo no se verifica nada.
-- `set null (evento_id)`: solo esa columna; proyecto_id es not null y es de la entrada.
alter table public.bitacora_campo
  add constraint bitacora_campo_evento_fkey
  foreign key (evento_id, proyecto_id)
  references public.proyecto_eventos (id, proyecto_id)
  on delete set null (evento_id);

create index idx_bitacora_evento on public.bitacora_campo (evento_id)
  where evento_id is not null;

-- ----------------------------------------------------------------------------
-- 2. Lectura de eventos para campo
-- ----------------------------------------------------------------------------
-- `proyecto_eventos_write` (for all, solo staff) se mantiene: las políticas
-- se suman con OR, así que esta solo amplía la lectura.
drop policy if exists "proyecto_eventos_select" on public.proyecto_eventos;
create policy "proyecto_eventos_select" on public.proyecto_eventos for select
  using (public.is_field_staff());
