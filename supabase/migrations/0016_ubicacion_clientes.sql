-- ============================================================================
-- IACA — Provincia, cantón y distrito del cliente
-- ============================================================================
-- Qué hace esta migración:
--   1. Agrega `provincia`, `canton` y `distrito` a `clientes`, igual que en
--      `proyectos`. El formulario los elige de las listas de
--      src/lib/costa-rica.ts y la Server Action valida la combinación; no se
--      duplica la lista en un check de SQL (habría que mantenerla en dos lados).
--   2. `direccion` se queda como "otras señas" (barrio, referencias). No hay
--      backfill: separar una dirección escrita a mano no es confiable, así que
--      los clientes existentes quedan con los tres campos en null.
-- ============================================================================

alter table public.clientes
  add column if not exists provincia text,
  add column if not exists canton text,
  add column if not exists distrito text;
