/**
 * Flujos de estados de proyecto, subproyecto y trámite — lógica pura, sin
 * acceso a datos, para que la puedan importar tanto los Server
 * Components/servicios como los Client Components (el `proyectos.service.ts`
 * sí toca Supabase y no se puede importar desde el cliente).
 *
 * Proyecto: Contacto → Cotización/Agenda → Cálculo → Georeferencia → Dibujo →
 * Trámite → Entrega. Trámite es una compuerta: no se pasa a Entrega mientras
 * haya subproyectos abiertos o trámites en curso (ver `motivoBloqueo`).
 *
 * Proyecto: se puede retroceder a cualquier estado anterior (corrección);
 * desde el último se puede Cerrar; desde cualquier punto, Cancelar; lo
 * cancelado se reabre al primer estado.
 *
 * Subproyecto: Pendiente → Enviado APT → Público e Inscrito (final) o Público
 * y Defectuoso, que se corrige y se reingresa a Enviado APT. Cancelar desde
 * cualquier punto; reabrir a Pendiente. Caer en Defectuoso o volver a
 * Pendiente cuenta una corrección. Más estados de segundo plano
 * (Mantenimiento, Apelación, Visado) que conviven con el principal: marcan lo
 * que el subproyecto ya completó, y se marcan solos al terminar su trámite
 * (`estadoSecundarioDeTramite`, 0021_...).
 *
 * Trámite principal: etapas CFIA/Registro Nacional. Visado, Mantenimiento y
 * Apelación: Pendiente → Enviado → Aprobado o Rechazado.
 *
 * Debe coincidir con 0013_.../0014_.../0017_.../0019_.../0021_...
 */
import type { Database } from "@/types/database";

export type ProyectoEstado = Database["public"]["Enums"]["proyecto_estado"];
export type SubproyectoEstado = Database["public"]["Enums"]["subproyecto_estado"];
export type SubproyectoEstadoSecundario =
  Database["public"]["Enums"]["subproyecto_estado_secundario"];

export const ESTADO_FLOW: ProyectoEstado[] = [
  "contacto",
  "cotizacion_agenda",
  "calculo",
  "georeferencia",
  "dibujo",
  "tramite",
  "entrega",
];

/**
 * A qué estados puede pasar un subproyecto desde cada uno. No es lineal:
 * Enviado APT se resuelve en Inscrito o en Defectuoso, y Defectuoso vuelve a
 * Enviado APT al reingresar. Público e Inscrito es final, como Cerrado.
 */
const SUBPROYECTO_TRANSICIONES: Record<SubproyectoEstado, SubproyectoEstado[]> = {
  pendiente: ["enviado_apt", "cancelado"],
  enviado_apt: ["pendiente", "publico_inscrito", "publico_defectuoso", "cancelado"],
  publico_defectuoso: ["pendiente", "enviado_apt", "cancelado"],
  publico_inscrito: [],
  cancelado: ["pendiente"],
};

export const SUBPROYECTO_ESTADOS_SECUNDARIOS = [
  "mantenimiento",
  "apelacion",
  "visado",
] as const satisfies readonly SubproyectoEstadoSecundario[];

export const SUBPROYECTO_ESTADO_SECUNDARIO_LABEL: Record<SubproyectoEstadoSecundario, string> = {
  mantenimiento: "Mantenimiento",
  apelacion: "Apelación",
  visado: "Visado",
};

/**
 * Transiciones válidas desde `desde` dentro de `flow`: cualquier estado
 * anterior (corrección), el siguiente, Cerrar desde el último y Cancelar.
 */
function transiciones<E extends string>(
  flow: readonly E[],
  desde: E | "cerrado" | "cancelado"
): (E | "cerrado" | "cancelado")[] {
  if (desde === "cerrado") return [];
  if (desde === "cancelado") return [flow[0]]; // reabrir

  const idx = flow.indexOf(desde);
  const opciones: (E | "cerrado" | "cancelado")[] = flow.slice(0, idx); // corrección
  opciones.push(idx < flow.length - 1 ? flow[idx + 1] : "cerrado"); // avanzar
  opciones.push("cancelado");
  return opciones;
}

/** Transiciones válidas de un proyecto. Se re-valida en el servidor. */
export function transicionesValidas(desde: ProyectoEstado): ProyectoEstado[] {
  return transiciones(ESTADO_FLOW, desde) as ProyectoEstado[];
}

/** Transiciones válidas de un subproyecto. Se re-valida en el servidor. */
export function transicionesSubproyecto(desde: SubproyectoEstado): SubproyectoEstado[] {
  return SUBPROYECTO_TRANSICIONES[desde];
}

/** Si ir de `desde` a `hacia` es volver atrás en el flujo (una corrección). */
export function esCorreccion(flow: readonly string[], desde: string, hacia: string): boolean {
  const i = flow.indexOf(desde);
  const j = flow.indexOf(hacia);
  return i >= 0 && j >= 0 && j < i;
}

/**
 * Si el cambio suma una corrección al subproyecto: caer en Público y
 * Defectuoso o volver a Pendiente. Igual que el trigger de 0019_...
 */
export function esCorreccionSubproyecto(desde: SubproyectoEstado, hacia: SubproyectoEstado): boolean {
  return (
    desde !== hacia &&
    (hacia === "publico_defectuoso" ||
      (hacia === "pendiente" && (desde === "enviado_apt" || desde === "publico_defectuoso")))
  );
}

export type TramiteEstado = Database["public"]["Enums"]["tramite_estado"];

/**
 * Estados no finales: bloquean el cierre y generan alertas. Debe coincidir
 * con `tramite_en_curso()` (0019_...). "Público y defectuoso" y "Rechazado"
 * siguen en curso: se corrige y se vuelve a presentar.
 */
export const TRAMITE_ESTADOS_EN_CURSO = [
  "pendiente",
  "sellado_cfia",
  "calificacion_rn",
  "publico_defectuoso",
  "enviado",
  "rechazado",
] as const satisfies readonly TramiteEstado[];

export type TramiteEstadoEnCurso = (typeof TRAMITE_ESTADOS_EN_CURSO)[number];

export function esTramiteEnCurso(estado: TramiteEstado): estado is TramiteEstadoEnCurso {
  return (TRAMITE_ESTADOS_EN_CURSO as readonly TramiteEstado[]).includes(estado);
}

/**
 * Nombre del campo del formulario para el umbral de un estado. Vive acá y no
 * en notificaciones.service.ts porque lo usa un componente cliente.
 */
export const umbralCampo = (estado: TramiteEstadoEnCurso) => `umbral_${estado}` as const;

/**
 * Estados con duración esperada: al superarla se notifica. Mezcla estados de
 * proyecto (Dibujo) y de subproyecto. Los de segundo plano no: marcan algo ya
 * completado (0021_...). Debe coincidir con `alertas_estado_umbral`.
 */
export const ALERTA_ESTADO_CLAVES = [
  "sub_pendiente",
  "sub_enviado_apt",
  "sub_publico_defectuoso",
  "dibujo",
] as const;

export type AlertaEstadoClave = (typeof ALERTA_ESTADO_CLAVES)[number];

export const ALERTA_ESTADO_LABEL: Record<AlertaEstadoClave, string> = {
  sub_pendiente: "Subproyecto pendiente",
  sub_enviado_apt: "Subproyecto enviado APT",
  sub_publico_defectuoso: "Subproyecto defectuoso",
  dibujo: "Dibujo (proyecto)",
};

export const duracionCampo = (clave: AlertaEstadoClave) => `duracion_${clave}` as const;

/** Estados de un trámite principal, en el orden en que se ofrecen. */
export const TRAMITE_ESTADOS_PRINCIPAL = [
  "pendiente",
  "sellado_cfia",
  "calificacion_rn",
  "publico_defectuoso",
  "publico_inscrito",
  "publico_aprobado",
  "publico_cancelado",
] as const satisfies readonly TramiteEstado[];

/**
 * Estados de un visado (0018_...), que usan también Mantenimiento y
 * Apelación. Rechazado sigue en curso: se corrige y se reenvía.
 */
export const TRAMITE_ESTADOS_VISADO = [
  "pendiente",
  "enviado",
  "aprobado",
  "rechazado",
] as const satisfies readonly TramiteEstado[];

/** Todos los estados de trámite; cuál aplica depende del tipo (`estadosDeTramite`). */
export const TRAMITE_ESTADOS = [
  ...TRAMITE_ESTADOS_PRINCIPAL,
  "enviado",
  "aprobado",
  "rechazado",
] as const satisfies readonly TramiteEstado[];

/** Estados que admite un trámite según su tipo. La base lo exige con un constraint (0021_...). */
export function estadosDeTramite(tipo: TramiteTipo): readonly TramiteEstado[] {
  return estadoSecundarioDeTramite(tipo) ? TRAMITE_ESTADOS_VISADO : TRAMITE_ESTADOS_PRINCIPAL;
}

export type TramiteTipo = Database["public"]["Enums"]["tramite_tipo"];

/** Trámites que se eligen para un subproyecto; los visados cuelgan de ellos. */
export const TRAMITE_TIPOS_PRINCIPALES = [
  "plano_catastrado",
  "consultoria",
  "alineamiento",
] as const satisfies readonly TramiteTipo[];

/** Sub-trámites: se necesitan para un trámite principal (`tramite_padre_id`, 0017_...). */
export const TRAMITE_TIPOS_VISADO = [
  "visado_municipal",
  "visado_invu",
  "visado_mopt",
  "visado_aya",
  "visado_otro",
] as const satisfies readonly TramiteTipo[];

/** Trámites de Mantenimiento y Apelación del subproyecto (0020_...). */
export const TRAMITE_TIPOS_SEGUNDO_PLANO = [
  "mantenimiento",
  "apelacion",
] as const satisfies readonly (TramiteTipo & SubproyectoEstadoSecundario)[];

export type TramiteTipoPrincipal = (typeof TRAMITE_TIPOS_PRINCIPALES)[number];
export type TramiteTipoVisado = (typeof TRAMITE_TIPOS_VISADO)[number];

export const TRAMITE_TIPOS = [
  ...TRAMITE_TIPOS_PRINCIPALES,
  ...TRAMITE_TIPOS_SEGUNDO_PLANO,
  ...TRAMITE_TIPOS_VISADO,
] as const satisfies readonly TramiteTipo[];

export const TRAMITE_TIPO_LABEL: Record<TramiteTipo, string> = {
  plano_catastrado: "Plano catastrado",
  consultoria: "Consultoría",
  alineamiento: "Alineamiento",
  mantenimiento: "Mantenimiento",
  apelacion: "Apelación",
  visado_municipal: "Visado municipal",
  visado_invu: "Visado INVU",
  visado_mopt: "Visado MOPT",
  visado_aya: "Visado AyA / ASADA",
  visado_otro: "Otro visado",
};

export function esVisado(tipo: TramiteTipo): tipo is TramiteTipoVisado {
  return (TRAMITE_TIPOS_VISADO as readonly TramiteTipo[]).includes(tipo);
}

/**
 * Qué casilla de segundo plano del subproyecto completa un trámite al
 * terminar (Aprobado), o `null` si es un trámite principal. Igual que
 * `tramite_estado_secundario()` (0021_...), que hace la marca.
 */
export function estadoSecundarioDeTramite(tipo: TramiteTipo): SubproyectoEstadoSecundario | null {
  if (esVisado(tipo)) return "visado";
  return (TRAMITE_TIPOS_SEGUNDO_PLANO as readonly TramiteTipo[]).includes(tipo)
    ? (tipo as SubproyectoEstadoSecundario)
    : null;
}

/**
 * Entidad con que se precarga cada trámite al elegirlo; se puede corregir.
 * Vacío = no hay una obvia y hay que escribirla. El visado municipal usa el
 * cantón del proyecto si lo tiene.
 */
export function entidadSugerida(tipo: TramiteTipo, canton?: string | null): string {
  switch (tipo) {
    case "plano_catastrado":
      return "Registro Nacional — Catastro";
    case "visado_municipal":
      return canton ? `Municipalidad de ${canton}` : "Municipalidad";
    case "visado_invu":
      return "INVU";
    case "visado_mopt":
      return "MOPT";
    case "visado_aya":
      return "AyA / ASADA";
    default:
      return "";
  }
}

/**
 * Visados que se marcan solos al elegir un trámite principal. Es una
 * sugerencia: se pueden desmarcar o agregar otros.
 */
export const VISADOS_SUGERIDOS: Record<TramiteTipoPrincipal, readonly TramiteTipoVisado[]> = {
  plano_catastrado: ["visado_municipal"],
  consultoria: [],
  alineamiento: [],
};

/**
 * Tipos de servicio que se pueden elegir para un proyecto. Lista cerrada: el
 * reporte KPI por servicio agrupa por el texto exacto, y con texto libre
 * aparecían variantes del mismo servicio.
 */
export const TIPOS_SERVICIO = [
  "Levantamiento",
  "Agrimensura",
  "Amojonamiento",
  "Curvas de nivel",
  "Plano catastrado",
  "Fraccionamiento",
] as const;

/**
 * Trámites principales que se marcan solos según el tipo de servicio del
 * proyecto (se busca por palabra: proyectos viejos tienen texto libre). Sin
 * coincidencia, el plano catastrado, que es el trámite habitual.
 */
export function tramitesSugeridos(tipoServicio?: string | null): TramiteTipoPrincipal[] {
  const t = (tipoServicio ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const sugeridos: TramiteTipoPrincipal[] = [];
  if (t.includes("catastr")) sugeridos.push("plano_catastrado");
  if (t.includes("alinea")) sugeridos.push("alineamiento");
  if (t.includes("consult")) sugeridos.push("consultoria");
  return sugeridos.length > 0 ? sugeridos : ["plano_catastrado"];
}

/** Inscrito es el final del subproyecto; uno cancelado tampoco bloquea: ya no tiene trabajo pendiente. */
export const SUBPROYECTO_ESTADOS_TERMINADOS: SubproyectoEstado[] = ["publico_inscrito", "cancelado"];

/**
 * Por qué no se puede cerrar un proyecto o subproyecto (o pasar un proyecto
 * de Trámite a Entrega), o `null` si se puede. Lo usa la UI para
 * deshabilitar la opción y el servicio para rechazarla. Para un subproyecto,
 * `subproyectosAbiertos` siempre es 0.
 */
export function motivoBloqueo({
  accion = "cerrar",
  tramitesEnCurso,
  subproyectosAbiertos = 0,
}: {
  accion?: "cerrar" | "pasar a Entrega" | "pasar a Público e Inscrito";
  tramitesEnCurso: number;
  subproyectosAbiertos?: number;
}): string | null {
  const motivos: string[] = [];
  if (tramitesEnCurso > 0) {
    motivos.push(
      tramitesEnCurso === 1 ? "1 trámite en curso" : `${tramitesEnCurso} trámites en curso`
    );
  }
  if (subproyectosAbiertos > 0) {
    motivos.push(
      subproyectosAbiertos === 1
        ? "1 subproyecto sin terminar"
        : `${subproyectosAbiertos} subproyectos sin terminar`
    );
  }
  return motivos.length > 0 ? `No se puede ${accion}: hay ${motivos.join(" y ")}.` : null;
}

type TramiteAgrupable = {
  id: string;
  tramite_padre_id: string | null;
  tipo_tramite: TramiteTipo;
  estado: TramiteEstado;
};

/**
 * Ordena una lista de trámites dejando cada sub-trámite justo debajo de su
 * padre (si el padre está en la lista; si no, queda en su lugar). Para cada
 * padre devuelve qué sub-trámites siguen en curso: la UI lo muestra como
 * aviso ("Esperando: Visado municipal"), no bloquea nada. Con una lista
 * filtrada, `todos` es la completa: el aviso no depende del filtro.
 */
export function agruparSubtramites<T extends TramiteAgrupable>(
  tramites: readonly T[],
  todos: readonly TramiteAgrupable[] = tramites
): { tramite: T; anidado: boolean; esperando: TramiteTipo[] }[] {
  const ids = new Set(tramites.map((t) => t.id));
  const hijos = new Map<string, T[]>();
  for (const t of tramites) {
    if (t.tramite_padre_id && ids.has(t.tramite_padre_id)) {
      hijos.set(t.tramite_padre_id, [...(hijos.get(t.tramite_padre_id) ?? []), t]);
    }
  }
  const esperando = new Map<string, TramiteTipo[]>();
  for (const s of todos) {
    if (s.tramite_padre_id && esTramiteEnCurso(s.estado)) {
      esperando.set(s.tramite_padre_id, [...(esperando.get(s.tramite_padre_id) ?? []), s.tipo_tramite]);
    }
  }

  return tramites
    .filter((t) => !(t.tramite_padre_id && ids.has(t.tramite_padre_id)))
    .flatMap((t) => [
      { tramite: t, anidado: false, esperando: esperando.get(t.id) ?? [] },
      ...(hijos.get(t.id) ?? []).map((s) => ({ tramite: s, anidado: true, esperando: [] })),
    ]);
}
