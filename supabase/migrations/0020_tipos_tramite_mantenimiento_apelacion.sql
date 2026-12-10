-- ============================================================================
-- IACA — Tipos de trámite Mantenimiento y Apelación (solo los valores del enum)
-- ============================================================================
-- Son los trámites de los estados de segundo plano del subproyecto del mismo
-- nombre, como los visados lo son de Visado: al terminar, marcan la casilla
-- del subproyecto (0021_...). Usan los estados de un visado.
--
-- Va en una migración aparte porque Postgres no deja usar un valor de enum en
-- la misma transacción en que se agrega (mismo motivo que 0018_...).
-- ============================================================================

alter type public.tramite_tipo add value if not exists 'mantenimiento';
alter type public.tramite_tipo add value if not exists 'apelacion';
