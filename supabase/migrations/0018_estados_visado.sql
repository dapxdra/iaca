-- ============================================================================
-- IACA — Estados propios de los visados (solo los valores del enum)
-- ============================================================================
-- Los visados siguen su propio flujo: Pendiente → Enviado → Aprobado o
-- Rechazado. Comparten `pendiente` con los trámites principales.
--
-- Va en una migración aparte porque Postgres no deja usar un valor de enum en
-- la misma transacción en que se agrega, y 0019_... los inserta en
-- `alertas_tramite_umbral` y los usa en constraints.
-- ============================================================================

alter type public.tramite_estado add value if not exists 'enviado' after 'pendiente';
alter type public.tramite_estado add value if not exists 'aprobado';
alter type public.tramite_estado add value if not exists 'rechazado';
