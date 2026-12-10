/**
 * Servicio de Trámites ante entidades gubernamentales.
 *
 * Regla de negocio clave (docs/REQUIREMENTS.md 4.5): "días sin revisión" NO
 * se almacena — se calcula en la vista `vw_tramites_sin_revision` para que la
 * alerta nunca quede desactualizada. Cuenta desde lo más reciente entre envío,
 * última revisión y último cambio de estado (0007_...). Cada estado en curso
 * tiene su propio umbral en `alertas_tramite_umbral` (0010_...).
 *
 * La última revisión no se escribe desde la app: es la fecha del último
 * cambio guardado y la sella un trigger (0021_...).
 *
 * Sub-trámites (0017_...): un trámite puede depender de otro
 * (`tramite_padre_id`), típicamente un visado que se necesita para el
 * principal. Un solo nivel y del mismo proyecto/subproyecto (trigger). El
 * padre no se bloquea por sus visados: la UI solo avisa.
 *
 * Autorización: RLS (0004_...). Escritura solo admin/oficina.
 */
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emptyToUndefined } from "@/lib/form";
import {
  TRAMITE_ESTADOS,
  estadosDeTramite,
  esTramiteEnCurso,
  esVisado,
  TRAMITE_TIPOS,
  TRAMITE_TIPO_LABEL,
  TRAMITE_TIPOS_PRINCIPALES,
  TRAMITE_TIPOS_VISADO,
  type TramiteTipo,
} from "@/lib/proyecto-flujo";
import type { DateRange } from "@/lib/date-range";
import type { Database } from "@/types/database";

export type TramiteEstado = Database["public"]["Enums"]["tramite_estado"];

export type Tramite = {
  id: string;
  proyecto_id: string;
  subproyecto_id: string | null;
  tramite_padre_id: string | null;
  entidad: string;
  tipo_tramite: TramiteTipo;
  numero_expediente: string | null;
  estado: TramiteEstado;
  fecha_envio: string | null;
  fecha_ultima_revision: string | null;
  notas: string | null;
  proyecto: { id: string; codigo: string; nombre: string } | null;
  subproyecto: { id: string; nombre: string } | null;
};

export type TramiteAlerta = {
  id: string;
  entidad: string;
  tipo_tramite: TramiteTipo;
  estado: TramiteEstado;
  fecha_envio: string | null;
  fecha_ultima_revision: string | null;
  dias_sin_revision: number | null;
  umbral_dias: number | null;
  proyecto_codigo: string;
  proyecto_nombre: string;
};

const SELECT =
  "id, proyecto_id, subproyecto_id, tramite_padre_id, entidad, tipo_tramite, numero_expediente, estado, " +
  "fecha_envio, fecha_ultima_revision, notas, " +
  "proyecto:proyectos!tramites_gubernamentales_proyecto_id_fkey(id, codigo, nombre), " +
  "subproyecto:subproyectos!tramites_gubernamentales_subproyecto_fkey(id, nombre)";

const optionalText = z.preprocess(emptyToUndefined, z.string().trim().max(200).optional());
const optionalDate = z.preprocess(
  emptyToUndefined,
  z.string().date("Fecha inválida").optional()
);

export const tramiteSchema = z
  .object({
    proyecto_id: z.guid("Seleccioná un proyecto"),
    // null (no undefined) para que al editar se pueda desasociar. La base
    // valida que el subproyecto sea del mismo proyecto (FK compuesta, 0008_...).
    subproyecto_id: z.preprocess(
      (v) => emptyToUndefined(v) ?? null,
      z.guid("Subproyecto inválido").nullable()
    ),
    // Igual que subproyecto_id: null para poder desvincularlo al editar.
    tramite_padre_id: z.preprocess(
      (v) => emptyToUndefined(v) ?? null,
      z.guid("Trámite inválido").nullable()
    ),
    entidad: z.string().trim().min(2, "Requerido").max(200),
    tipo_tramite: z.enum(TRAMITE_TIPOS, "Seleccioná un tipo"),
    numero_expediente: optionalText,
    estado: z.enum(TRAMITE_ESTADOS),
    fecha_envio: optionalDate,
    notas: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
  })
  .refine((v) => v.estado === "pendiente" || v.fecha_envio, {
    message: "Registrá la fecha de envío para este estado.",
    path: ["fecha_envio"],
  })
  // Visados, mantenimiento y apelación usan sus propios estados; la base lo
  // exige con un constraint (0021_...).
  .refine((v) => estadosDeTramite(v.tipo_tramite).includes(v.estado), {
    message: "Ese estado no aplica a este tipo de trámite.",
    path: ["estado"],
  });

export type TramiteInput = z.infer<typeof tramiteSchema>;

export async function listTramites(proyectoId?: string): Promise<Tramite[]> {
  const supabase = await createClient();
  let query = supabase
    .from("tramites_gubernamentales")
    .select(SELECT)
    .order("fecha_envio", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (proyectoId) query = query.eq("proyecto_id", proyectoId);

  const { data, error } = await query;
  if (error) throw new Error("No se pudieron cargar los trámites.");
  return (data ?? []) as unknown as Tramite[];
}

/** Grupos del filtro de estado, además de cada estado suelto. */
export const TRAMITE_FILTRO_ESTADO_GRUPOS = { en_curso: "En curso", terminados: "Terminados" } as const;

/** Además de cada tipo suelto, todos los visados juntos. */
export const TRAMITE_FILTRO_TIPO_VISADOS = "visados";

export type TramiteFiltros = {
  q?: string;
  /** `en_curso`, `terminados` o un estado. */
  estado?: string;
  /** `visados` o un tipo. */
  tipo?: string;
  fechaEnvio?: DateRange;
};

const sinAcentos = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Filtra la lista ya cargada, no en la consulta: la búsqueda cruza el código y
 * el nombre del proyecto y del subproyecto (tablas unidas), que PostgREST no
 * deja combinar en un mismo `or` con las columnas del trámite. Además, el
 * "Esperando: …" de un trámite se calcula sobre la lista completa
 * (`agruparSubtramites`), así que igual hace falta cargarla entera.
 */
export function filtrarTramites(tramites: readonly Tramite[], f: TramiteFiltros): Tramite[] {
  const q = sinAcentos(f.q?.trim() ?? "");
  const { desde, hasta } = f.fechaEnvio ?? {};
  return tramites.filter((t) => {
    if (f.estado === "en_curso" && !esTramiteEnCurso(t.estado)) return false;
    if (f.estado === "terminados" && esTramiteEnCurso(t.estado)) return false;
    if (f.estado && !(f.estado in TRAMITE_FILTRO_ESTADO_GRUPOS) && t.estado !== f.estado) return false;
    if (f.tipo === TRAMITE_FILTRO_TIPO_VISADOS ? !esVisado(t.tipo_tramite) : f.tipo && t.tipo_tramite !== f.tipo) {
      return false;
    }
    // Sin fecha de envío no entra en ningún rango (igual que antes, en SQL).
    if ((desde || hasta) && !t.fecha_envio) return false;
    if (desde && t.fecha_envio! < desde) return false;
    if (hasta && t.fecha_envio! > hasta) return false;
    if (!q) return true;
    return sinAcentos(
      [
        t.proyecto?.codigo,
        t.proyecto?.nombre,
        t.subproyecto?.nombre,
        t.entidad,
        t.numero_expediente,
        TRAMITE_TIPO_LABEL[t.tipo_tramite],
      ]
        .filter(Boolean)
        .join(" ")
    ).includes(q);
  });
}

/**
 * Trámites abiertos sin revisión, del más viejo al más nuevo. Sin
 * `umbralDias`, los que superan el umbral de su propio estado (lo mismo que
 * avisan las notificaciones); con él, los que superan ese número fijo.
 */
export async function listAlertas(umbralDias?: number): Promise<TramiteAlerta[]> {
  const supabase = await createClient();
  let query = supabase
    .from("vw_tramites_sin_revision")
    .select(
      "id, entidad, tipo_tramite, estado, fecha_envio, fecha_ultima_revision, dias_sin_revision, umbral_dias, proyecto_codigo, proyecto_nombre"
    )
    .order("dias_sin_revision", { ascending: false });
  query =
    umbralDias === undefined
      ? query.eq("supera_umbral", true)
      : query.gte("dias_sin_revision", umbralDias);
  const { data, error } = await query;
  if (error) throw new Error("No se pudieron cargar las alertas de trámites.");
  return (data ?? []) as unknown as TramiteAlerta[];
}

/** Trámite tal como lo ve el cliente en su portal: sin notas ni responsable. */
export type TramiteCliente = {
  id: string;
  subproyecto_nombre: string | null;
  entidad: string;
  tipo_tramite: TramiteTipo;
  numero_expediente: string | null;
  estado: TramiteEstado;
  fecha_envio: string | null;
  fecha_ultima_revision: string | null;
};

/**
 * Trámites de un proyecto del cliente actual. La vista (0011_...) ya filtra
 * por el cliente del usuario; para cualquier otro rol devuelve vacío.
 */
export async function listTramitesCliente(proyectoId: string): Promise<TramiteCliente[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vw_tramites_cliente")
    .select(
      "id, subproyecto_nombre, entidad, tipo_tramite, numero_expediente, estado, fecha_envio, fecha_ultima_revision"
    )
    .eq("proyecto_id", proyectoId)
    .order("fecha_envio", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron cargar los trámites.");
  return (data ?? []) as unknown as TramiteCliente[];
}

/**
 * Los triggers de la base (sub-trámite inválido, cierre bloqueado) lanzan
 * `raise exception` (código P0001) con un mensaje pensado para el usuario: se
 * muestra tal cual. Cualquier otro error queda con el mensaje genérico.
 */
function errorTramite(error: { code?: string; message: string }, generico: string): Error {
  return new Error(error.code === "P0001" ? error.message : generico);
}

export async function createTramite(input: TramiteInput): Promise<void> {
  const data = tramiteSchema.parse(input);
  const supabase = await createClient();
  const { error } = await supabase.from("tramites_gubernamentales").insert(data);
  if (error) throw errorTramite(error, "No se pudo crear el trámite.");
}

export async function updateTramite(id: string, input: TramiteInput): Promise<void> {
  const data = tramiteSchema.parse(input);
  const supabase = await createClient();
  const { error } = await supabase
    .from("tramites_gubernamentales")
    .update(data)
    .eq("id", id);
  if (error) throw errorTramite(error, "No se pudo actualizar el trámite.");
}

export const cambiarEstadoTramiteSchema = z.object({
  id: z.guid(),
  estado: z.enum(TRAMITE_ESTADOS),
  // Solo se pide si el trámite todavía no tiene envío y sale de Pendiente.
  fecha_envio: optionalDate,
});

/**
 * Cambio de estado desde la tabla, sin abrir el formulario. Valida lo mismo
 * que `tramiteSchema`: el estado tiene que ser de su tipo, y fuera de
 * Pendiente hace falta la fecha de envío. Una fecha ya registrada no se pisa.
 */
export async function cambiarEstadoTramite(
  input: z.infer<typeof cambiarEstadoTramiteSchema>
): Promise<void> {
  const { id, estado, fecha_envio } = cambiarEstadoTramiteSchema.parse(input);
  const supabase = await createClient();

  const { data: actual, error: readErr } = await supabase
    .from("tramites_gubernamentales")
    .select("tipo_tramite, fecha_envio")
    .eq("id", id)
    .single();
  if (readErr || !actual) throw new Error("No se pudo leer el trámite.");

  if (!estadosDeTramite(actual.tipo_tramite).includes(estado)) {
    throw new Error("Ese estado no aplica a este tipo de trámite.");
  }
  const envioNuevo = actual.fecha_envio ? undefined : fecha_envio;
  if (estado !== "pendiente" && !actual.fecha_envio && !envioNuevo) {
    throw new Error("Registrá la fecha de envío para este estado.");
  }

  const { data, error } = await supabase
    .from("tramites_gubernamentales")
    .update(envioNuevo ? { estado, fecha_envio: envioNuevo } : { estado })
    .eq("id", id)
    .select("id");
  if (error) throw errorTramite(error, "No se pudo cambiar el estado del trámite.");
  if (!data?.length) throw new Error("No tenés permiso para cambiar este trámite.");
}

/** Trámites que pueden ser padre (los que no son sub-trámite), para el formulario. */
export type TramitePadreOption = {
  id: string;
  proyecto_id: string;
  subproyecto_id: string | null;
  entidad: string;
  tipo_tramite: TramiteTipo;
};

export async function listTramitePadreOptions(): Promise<TramitePadreOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tramites_gubernamentales")
    .select("id, proyecto_id, subproyecto_id, entidad, tipo_tramite")
    .is("tramite_padre_id", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron cargar los trámites.");
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Selección de trámites con visados (subproyecto nuevo o "Agregar trámites")
// ---------------------------------------------------------------------------
const entidadSchema = z.string().trim().min(2, "Indicá la entidad de cada trámite.").max(200);

/**
 * Lo que arma el selector de trámites: cada principal con sus visados. Llega
 * como JSON en un solo campo porque `parseForm` usa `Object.fromEntries`,
 * que se queda con un valor por nombre y perdería las casillas repetidas.
 */
export const seleccionTramitesSchema = z.preprocess(
  (v) => {
    if (typeof v !== "string" || v.trim() === "") return [];
    try {
      return JSON.parse(v);
    } catch {
      return v; // lo rechaza el schema con su mensaje
    }
  },
  z
    .array(
      z.object({
        tipo: z.enum(TRAMITE_TIPOS_PRINCIPALES),
        entidad: entidadSchema,
        visados: z
          .array(z.object({ tipo: z.enum(TRAMITE_TIPOS_VISADO), entidad: entidadSchema }))
          .max(TRAMITE_TIPOS_VISADO.length),
      }),
      "Selección de trámites inválida."
    )
    .max(TRAMITE_TIPOS_PRINCIPALES.length)
);

export type SeleccionTramites = z.infer<typeof seleccionTramitesSchema>;

/**
 * Crea los trámites elegidos (en Pendiente) y sus visados enlazados al padre.
 * Los ids de los padres se generan acá para insertar los visados sin esperar
 * a leerlos de vuelta. Si algo falla, borra lo que alcanzó a crear: no quedan
 * trámites a medias.
 */
export async function crearTramitesConVisados({
  proyectoId,
  subproyectoId,
  seleccion,
}: {
  proyectoId: string;
  subproyectoId: string | null;
  seleccion: SeleccionTramites;
}): Promise<number> {
  if (seleccion.length === 0) return 0;
  const supabase = await createClient();
  const base = { proyecto_id: proyectoId, subproyecto_id: subproyectoId, estado: "pendiente" as const };

  const padres = seleccion.map((t) => ({
    ...base,
    id: crypto.randomUUID(),
    tipo_tramite: t.tipo,
    entidad: t.entidad,
  }));
  const visados = seleccion.flatMap((t, i) =>
    t.visados.map((v) => ({
      ...base,
      tramite_padre_id: padres[i].id,
      tipo_tramite: v.tipo,
      entidad: v.entidad,
    }))
  );

  const { error } = await supabase.from("tramites_gubernamentales").insert(padres);
  if (error) throw errorTramite(error, "No se pudieron crear los trámites.");

  if (visados.length > 0) {
    const { error: errorVisados } = await supabase
      .from("tramites_gubernamentales")
      .insert(visados);
    if (errorVisados) {
      await supabase
        .from("tramites_gubernamentales")
        .delete()
        .in("id", padres.map((p) => p.id));
      throw errorTramite(errorVisados, "No se pudieron crear los visados. No se guardó ningún trámite.");
    }
  }
  return padres.length + visados.length;
}

export const agregarTramitesSchema = z
  .object({
    proyecto_id: z.guid(),
    subproyecto_id: z.preprocess((v) => emptyToUndefined(v) ?? null, z.guid().nullable()),
    tramites: seleccionTramitesSchema,
  })
  .refine((v) => v.tramites.length > 0, {
    path: ["tramites"],
    message: "Elegí al menos un trámite.",
  });

export async function deleteTramite(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("tramites_gubernamentales").delete().eq("id", id);
  if (error) throw new Error("No se pudo eliminar el trámite.");
}
