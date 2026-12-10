/**
 * Servicio de Proyectos y Subproyectos.
 *
 * Reglas de negocio que viven acá (no en la UI):
 *  - El código `IACA-<año>-<NNN>` se genera solo al crear; nunca lo digita el
 *    usuario. Se calcula a partir del último código del año en curso.
 *  - Los flujos de proyecto y subproyecto están en `lib/proyecto-flujo.ts`;
 *    `cambiarEstado` y `cambiarEstadoSubproyecto` validan la transición.
 *  - Al pasar a "entrega" sin fecha de entrega real, se deja como está (la
 *    fecha real se registra aparte); al "cerrar" se exige fecha de entrega real.
 *  - No se cierra un proyecto, ni pasa de Trámite a Entrega, con trámites
 *    en curso o subproyectos sin cerrar; no se cierra un subproyecto con
 *    trámites en curso propios. Los triggers de 0008_.../0013_.../0017_... lo
 *    garantizan en la base; acá se valida antes para dar un mensaje claro.
 *  - Cada retroceso de un subproyecto (ej. Minutas → Carga APT) suma una
 *    corrección; lo cuenta un trigger de 0013_...
 *
 * Autorización: RLS (0004_...). Escritura solo admin/oficina.
 */
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emptyToUndefined, vaciosANull } from "@/lib/form";
import { crearTramitesConVisados, seleccionTramitesSchema } from "@/services/tramites.service";
import { errorUbicacion, REGIONES } from "@/lib/costa-rica";
import {
  ESTADO_FLOW,
  SUBPROYECTO_ESTADOS_SECUNDARIOS,
  SUBPROYECTO_ESTADOS_TERMINADOS,
  TRAMITE_ESTADOS_EN_CURSO,
  motivoBloqueo,
  transicionesSubproyecto,
  transicionesValidas,
  type ProyectoEstado,
  type SubproyectoEstado,
  type SubproyectoEstadoSecundario,
} from "@/lib/proyecto-flujo";
import type { DateRange } from "@/lib/date-range";
import type { Database } from "@/types/database";

export { ESTADO_FLOW, transicionesValidas };
export type { ProyectoEstado };

export type ProyectoListItem = {
  id: string;
  codigo: string;
  nombre: string;
  estado: ProyectoEstado;
  zona: string | null;
  tipo_servicio: string | null;
  fecha_estimada_entrega: string | null;
  cliente: { id: string; nombre: string } | null;
};

export type ProyectoDetalle = ProyectoListItem & {
  descripcion: string | null;
  provincia: string | null;
  canton: string | null;
  distrito: string | null;
  fecha_inicio: string | null;
  fecha_entrega_real: string | null;
  monto_cobrar: number | null;
  responsable: { id: string; full_name: string } | null;
  created_at: string;
  /** Entero del banco (pago de derechos del trámite); quién y cuándo lo sella un trigger (0019_...). */
  entero_pagado: boolean;
  entero_pagado_at: string | null;
  entero_pagado_por: { full_name: string } | null;
};

export type ProyectoFilters = {
  search?: string;
  estado?: ProyectoEstado;
  zona?: string;
  clienteId?: string;
  responsableId?: string;
  fechaInicio?: DateRange;
};

const LIST_SELECT =
  "id, codigo, nombre, estado, zona, tipo_servicio, fecha_estimada_entrega, cliente:clientes!proyectos_cliente_id_fkey(id, nombre)";

const DETALLE_SELECT = `${LIST_SELECT}, descripcion, provincia, canton, distrito, fecha_inicio, fecha_entrega_real, monto_cobrar, created_at, responsable:profiles!proyectos_responsable_id_fkey(id, full_name), entero_pagado, entero_pagado_at, entero_pagado_por:profiles!proyectos_entero_pagado_por_fkey(full_name)`;

const optionalText = z.preprocess(emptyToUndefined, z.string().trim().max(200).optional());
const optionalDate = z.preprocess(
  emptyToUndefined,
  z.string().date("Fecha inválida").optional()
);
const optionalUuid = z.preprocess(emptyToUndefined, z.guid().optional());

export const proyectoSchema = z.object({
  nombre: z.string().trim().min(3, "Requerido").max(200),
  cliente_id: z.guid("Seleccioná un cliente"),
  tipo_servicio: optionalText,
  descripcion: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
  provincia: optionalText,
  canton: optionalText,
  distrito: optionalText,
  zona: z.preprocess(
    emptyToUndefined,
    z.enum(REGIONES, { message: "Elegí una región de la lista." }).optional()
  ),
  responsable_id: optionalUuid,
  fecha_inicio: optionalDate,
  fecha_estimada_entrega: optionalDate,
  fecha_entrega_real: optionalDate,
}).superRefine((d, ctx) => {
  const error = errorUbicacion(d);
  if (error) ctx.addIssue({ code: "custom", path: [error.campo], message: error.mensaje });
});

export type ProyectoInput = z.infer<typeof proyectoSchema>;

export async function listProyectos(filters: ProyectoFilters = {}): Promise<ProyectoListItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("proyectos")
    .select(LIST_SELECT)
    .order("codigo", { ascending: false });

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    query = query.or(`codigo.ilike.${term},nombre.ilike.${term}`);
  }
  if (filters.estado) query = query.eq("estado", filters.estado);
  if (filters.zona?.trim()) query = query.eq("zona", filters.zona.trim());
  if (filters.clienteId) query = query.eq("cliente_id", filters.clienteId);
  if (filters.responsableId) query = query.eq("responsable_id", filters.responsableId);
  if (filters.fechaInicio?.desde) query = query.gte("fecha_inicio", filters.fechaInicio.desde);
  if (filters.fechaInicio?.hasta) query = query.lte("fecha_inicio", filters.fechaInicio.hasta);

  const { data, error } = await query;
  if (error) throw new Error("No se pudo cargar la lista de proyectos.");
  return (data ?? []) as unknown as ProyectoListItem[];
}

export async function getProyecto(id: string): Promise<ProyectoDetalle | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select(DETALLE_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar el proyecto.");
  return (data as unknown as ProyectoDetalle) ?? null;
}

/** Zonas distintas ya usadas, para el filtro y el autocompletado. */
export async function listZonas(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("zona")
    .not("zona", "is", null);
  if (error) throw new Error("No se pudieron cargar las zonas.");
  const unique = new Set((data ?? []).map((r) => r.zona).filter((z): z is string => !!z));
  return [...unique].sort();
}

/**
 * Tipos de servicio ya usados, para el autocompletado: el reporte por tipo de
 * servicio agrupa por el texto exacto, así se evitan variantes del mismo.
 */
export async function listTiposServicio(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("tipo_servicio")
    .not("tipo_servicio", "is", null);
  if (error) throw new Error("No se pudieron cargar los tipos de servicio.");
  const unique = new Set(
    (data ?? []).map((r) => r.tipo_servicio).filter((t): t is string => !!t)
  );
  return [...unique].sort();
}

async function nextCodigo(supabase: Awaited<ReturnType<typeof createClient>>): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `IACA-${year}-`;
  const { data, error } = await supabase
    .from("proyectos")
    .select("codigo")
    .like("codigo", `${prefix}%`)
    .order("codigo", { ascending: false })
    .limit(1);
  if (error) throw new Error("No se pudo generar el código del proyecto.");

  const last = data?.[0]?.codigo;
  const lastNum = last ? Number.parseInt(last.slice(prefix.length), 10) : 0;
  const next = Number.isNaN(lastNum) ? 1 : lastNum + 1;
  return `${prefix}${String(next).padStart(3, "0")}`;
}

export async function createProyecto(input: ProyectoInput): Promise<{ id: string; codigo: string }> {
  const data = proyectoSchema.parse(input);
  const supabase = await createClient();
  const codigo = await nextCodigo(supabase);

  const { data: row, error } = await supabase
    .from("proyectos")
    .insert({ ...data, codigo })
    .select("id, codigo")
    .single();
  if (error) throw new Error("No se pudo crear el proyecto.");
  return row;
}

export async function updateProyecto(id: string, input: ProyectoInput): Promise<void> {
  const data = proyectoSchema.parse(input);
  const supabase = await createClient();
  const { error } = await supabase
    .from("proyectos")
    .update(vaciosANull(data, Object.keys(proyectoSchema.shape)))
    .eq("id", id);
  if (error) throw new Error("No se pudo actualizar el proyecto.");
}

export const cambiarEstadoSchema = z.object({
  id: z.guid(),
  estado: z.enum([
    "contacto",
    "cotizacion_agenda",
    "calculo",
    "georeferencia",
    "dibujo",
    "tramite",
    "entrega",
    "cerrado",
    "cancelado",
  ]),
  fecha_entrega_real: optionalDate,
});

export async function cambiarEstado(
  input: z.infer<typeof cambiarEstadoSchema>
): Promise<void> {
  const { id, estado, fecha_entrega_real } = cambiarEstadoSchema.parse(input);
  const supabase = await createClient();

  const { data: actual, error: readErr } = await supabase
    .from("proyectos")
    .select("estado, fecha_entrega_real")
    .eq("id", id)
    .single();
  if (readErr || !actual) throw new Error("No se pudo leer el estado actual del proyecto.");

  if (!transicionesValidas(actual.estado).includes(estado)) {
    throw new Error(`Transición no permitida: ${actual.estado} → ${estado}.`);
  }

  const patch: Database["public"]["Tables"]["proyectos"]["Update"] = { estado };
  if (estado === "cerrado") {
    const fecha = fecha_entrega_real ?? actual.fecha_entrega_real;
    if (!fecha) throw new Error("Para cerrar el proyecto registrá la fecha de entrega real.");
    patch.fecha_entrega_real = fecha;
  }
  if (estado === "cerrado" || (actual.estado === "tramite" && estado === "entrega")) {
    const motivo = motivoBloqueo({
      accion: estado === "cerrado" ? "cerrar" : "pasar a Entrega",
      ...(await getPendientesCierre(supabase, { proyectoId: id })),
    });
    if (motivo) throw new Error(motivo);
  }

  const { error } = await supabase.from("proyectos").update(patch).eq("id", id);
  if (error) throw new Error("No se pudo cambiar el estado del proyecto.");
}

/**
 * Trámites en curso (y, para un proyecto, subproyectos sin terminar) que
 * impiden el cierre. Para un subproyecto solo cuentan sus propios trámites.
 */
async function getPendientesCierre(
  supabase: Awaited<ReturnType<typeof createClient>>,
  target: { proyectoId: string } | { subproyectoId: string }
): Promise<{ tramitesEnCurso: number; subproyectosAbiertos: number }> {
  let tramites = supabase
    .from("tramites_gubernamentales")
    .select("id", { count: "exact", head: true })
    .in("estado", TRAMITE_ESTADOS_EN_CURSO);
  tramites =
    "proyectoId" in target
      ? tramites.eq("proyecto_id", target.proyectoId)
      : tramites.eq("subproyecto_id", target.subproyectoId);

  const subproyectos =
    "proyectoId" in target
      ? supabase
          .from("subproyectos")
          .select("id", { count: "exact", head: true })
          .eq("proyecto_id", target.proyectoId)
          .not("estado", "in", `(${SUBPROYECTO_ESTADOS_TERMINADOS.join(",")})`)
      : null;

  const [t, s] = await Promise.all([tramites, subproyectos]);
  if (t.error || s?.error) throw new Error("No se pudo verificar si se puede cerrar.");
  return { tramitesEnCurso: t.count ?? 0, subproyectosAbiertos: s?.count ?? 0 };
}

export async function deleteProyecto(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("proyectos").delete().eq("id", id);
  if (error) throw new Error("No se pudo eliminar el proyecto.");
}

/** Opciones para selects (bitácora, trámites, cobros). */
export async function listProyectoOptions(): Promise<
  { id: string; codigo: string; nombre: string }[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("id, codigo, nombre")
    .not("estado", "in", "(cancelado)")
    .order("codigo", { ascending: false });
  if (error) throw new Error("No se pudo cargar la lista de proyectos.");
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Subproyectos
// ---------------------------------------------------------------------------
export type Subproyecto = {
  id: string;
  proyecto_id: string;
  nombre: string;
  descripcion: string | null;
  estado: SubproyectoEstado;
  estados_secundarios: SubproyectoEstadoSecundario[];
  correcciones: number;
  orden: number;
};

const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());

export const subproyectoSchema = z
  .object({
    proyecto_id: z.guid(),
    nombre: z.string().trim().min(2, "Requerido").max(200),
    descripcion: z.preprocess(emptyToUndefined, z.string().trim().max(1000).optional()),
    // Si se marca, los trámites elegidos (y sus visados) se crean junto con el
    // subproyecto, en estado pendiente.
    necesita_tramite: checkbox,
    tramites: seleccionTramitesSchema,
  })
  .superRefine((v, ctx) => {
    if (v.necesita_tramite && v.tramites.length === 0) {
      ctx.addIssue({ code: "custom", path: ["tramites"], message: "Elegí al menos un trámite." });
    }
  });

export async function listSubproyectos(proyectoId: string): Promise<Subproyecto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subproyectos")
    .select("id, proyecto_id, nombre, descripcion, estado, estados_secundarios, correcciones, orden")
    .eq("proyecto_id", proyectoId)
    .order("orden")
    .order("nombre");
  if (error) throw new Error("No se pudieron cargar los subproyectos.");
  return data ?? [];
}

export async function createSubproyecto(
  input: z.infer<typeof subproyectoSchema>
): Promise<void> {
  const { necesita_tramite, tramites, ...subproyecto } = subproyectoSchema.parse(input);
  const supabase = await createClient();
  const { data: creado, error } = await supabase
    .from("subproyectos")
    .insert(subproyecto)
    .select("id")
    .single();
  if (error) throw new Error("No se pudo crear el subproyecto.");
  if (!necesita_tramite) return;

  try {
    await crearTramitesConVisados({
      proyectoId: subproyecto.proyecto_id,
      subproyectoId: creado.id,
      seleccion: tramites,
    });
  } catch {
    // Se deshace el subproyecto: quedaría creado sin los trámites que se pidieron.
    await supabase.from("subproyectos").delete().eq("id", creado.id);
    throw new Error("No se pudieron crear los trámites del subproyecto. No se guardó nada.");
  }
}

/**
 * Editar un subproyecto: solo su nombre y descripción. El estado y los de
 * segundo plano tienen sus propios controles; los trámites, "Agregar trámites".
 */
export const updateSubproyectoSchema = z.object({
  id: z.guid(),
  nombre: z.string().trim().min(2, "Requerido").max(200),
  // null, no undefined: si se vacía el campo, se borra la descripción.
  descripcion: z.preprocess(
    (v) => emptyToUndefined(v) ?? null,
    z.string().trim().max(1000).nullable()
  ),
});

export async function updateSubproyecto({
  id,
  ...cambios
}: z.infer<typeof updateSubproyectoSchema>): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subproyectos")
    .update(cambios)
    .eq("id", id)
    .select("id");
  if (error) throw new Error("No se pudo guardar el subproyecto.");
  if (!data?.length) throw new Error("No tenés permiso para cambiar este subproyecto.");
}

/** Opciones para el select de subproyecto del formulario de trámites. */
export async function listSubproyectoOptions(): Promise<
  { id: string; proyecto_id: string; nombre: string }[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subproyectos")
    .select("id, proyecto_id, nombre")
    .order("orden")
    .order("nombre");
  if (error) throw new Error("No se pudo cargar la lista de subproyectos.");
  return data ?? [];
}

export const cambiarEstadoSubproyectoSchema = z.object({
  id: z.guid(),
  estado: z.enum(["pendiente", "enviado_apt", "publico_defectuoso", "publico_inscrito", "cancelado"]),
});

export async function cambiarEstadoSubproyecto(
  input: z.infer<typeof cambiarEstadoSubproyectoSchema>
): Promise<void> {
  const { id, estado } = cambiarEstadoSubproyectoSchema.parse(input);
  const supabase = await createClient();

  const { data: actual, error: readErr } = await supabase
    .from("subproyectos")
    .select("estado")
    .eq("id", id)
    .single();
  if (readErr || !actual) throw new Error("No se pudo leer el estado actual del subproyecto.");

  if (!transicionesSubproyecto(actual.estado).includes(estado)) {
    throw new Error(`Transición no permitida: ${actual.estado} → ${estado}.`);
  }

  // Público e Inscrito es el final del subproyecto: exige sus trámites resueltos.
  if (estado === "publico_inscrito") {
    const motivo = motivoBloqueo({
      accion: "pasar a Público e Inscrito",
      ...(await getPendientesCierre(supabase, { subproyectoId: id })),
    });
    if (motivo) throw new Error(motivo);
  }

  const { error } = await supabase.from("subproyectos").update({ estado }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar el estado del subproyecto.");
}

/** Un checkbox por estado de segundo plano; se guardan como lista. */
export const estadosSecundariosSchema = z
  .object({
    id: z.guid(),
    mantenimiento: checkbox,
    apelacion: checkbox,
    visado: checkbox,
  })
  .transform(({ id, ...marcas }) => ({
    id,
    estados_secundarios: SUBPROYECTO_ESTADOS_SECUNDARIOS.filter((e) => marcas[e]),
  }));

export async function actualizarEstadosSecundarios({
  id,
  estados_secundarios,
}: z.infer<typeof estadosSecundariosSchema>): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("subproyectos")
    .update({ estados_secundarios })
    .eq("id", id);
  if (error) throw new Error("No se pudieron actualizar los estados de segundo plano.");
}

export const enteroPagadoSchema = z.object({ id: z.guid(), entero_pagado: checkbox });

/** Marca o desmarca el entero del banco. La fecha y el usuario los pone la base. */
export async function marcarEnteroPagado({
  id,
  entero_pagado,
}: z.infer<typeof enteroPagadoSchema>): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .update({ entero_pagado })
    .eq("id", id)
    .select("id");
  if (error) throw new Error("No se pudo guardar el estado del entero.");
  if (!data?.length) throw new Error("No tenés permiso para cambiar este proyecto.");
}

export async function deleteSubproyecto(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("subproyectos").delete().eq("id", id);
  if (error) throw new Error("No se pudo eliminar el subproyecto.");
}
