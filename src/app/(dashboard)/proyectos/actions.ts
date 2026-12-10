"use server";

import { z } from "zod";
import { makeFormAction, idOnlySchema } from "@/lib/action";
import {
  proyectoSchema,
  cambiarEstadoSchema,
  cambiarEstadoSubproyectoSchema,
  estadosSecundariosSchema,
  enteroPagadoSchema,
  subproyectoSchema,
  updateSubproyectoSchema,
  updateSubproyecto,
  actualizarEstadosSecundarios,
  marcarEnteroPagado,
  createProyecto,
  updateProyecto,
  deleteProyecto,
  cambiarEstado,
  cambiarEstadoSubproyecto,
  createSubproyecto,
  deleteSubproyecto,
} from "@/services/proyectos.service";
import { eventoSchema, createEvento, deleteEvento } from "@/services/eventos.service";
import { agregarTramitesSchema, crearTramitesConVisados } from "@/services/tramites.service";

export const createProyectoAction = makeFormAction({
  schema: proyectoSchema,
  handler: (data) => createProyecto(data).then(() => undefined),
  revalidate: ["/proyectos", "/cobros", "/kpi"],
  successMessage: "Proyecto creado.",
});

export const updateProyectoAction = makeFormAction({
  // safeExtend: `extend` no admite esquemas con refinamientos (la validación de ubicación).
  schema: proyectoSchema.safeExtend({ id: z.guid() }),
  handler: ({ id, ...data }) => updateProyecto(id, data),
  revalidate: ["/proyectos", "/cobros", "/kpi"],
  successMessage: "Cambios guardados.",
});

export const deleteProyectoAction = makeFormAction({
  schema: idOnlySchema,
  handler: ({ id }) => deleteProyecto(id),
  revalidate: ["/proyectos", "/cobros", "/kpi"],
  successMessage: "Proyecto eliminado.",
});

export const cambiarEstadoAction = makeFormAction({
  schema: cambiarEstadoSchema,
  handler: (data) => cambiarEstado(data),
  revalidate: ["/proyectos", "/kpi"],
  successMessage: "Estado actualizado.",
});

export const createSubproyectoAction = makeFormAction({
  schema: subproyectoSchema,
  handler: (data) => createSubproyecto(data),
  revalidate: ["/proyectos", "/tramites"],
  successMessage: "Subproyecto agregado.",
});

// También /tramites: muestra el nombre del subproyecto en cada trámite.
export const updateSubproyectoAction = makeFormAction({
  schema: updateSubproyectoSchema,
  handler: (data) => updateSubproyecto(data),
  revalidate: ["/proyectos", "/tramites"],
  successMessage: "Subproyecto actualizado.",
});

export const deleteSubproyectoAction = makeFormAction({
  schema: idOnlySchema,
  handler: ({ id }) => deleteSubproyecto(id),
  revalidate: "/proyectos",
  successMessage: "Subproyecto eliminado.",
});

export const cambiarEstadoSubproyectoAction = makeFormAction({
  schema: cambiarEstadoSubproyectoSchema,
  handler: (data) => cambiarEstadoSubproyecto(data),
  revalidate: "/proyectos",
  successMessage: "Estado del subproyecto actualizado.",
});

export const agregarTramitesAction = makeFormAction({
  schema: agregarTramitesSchema,
  handler: async ({ proyecto_id, subproyecto_id, tramites }) => {
    const n = await crearTramitesConVisados({
      proyectoId: proyecto_id,
      subproyectoId: subproyecto_id,
      seleccion: tramites,
    });
    return n === 1 ? "Se creó 1 trámite." : `Se crearon ${n} trámites.`;
  },
  revalidate: ["/proyectos", "/tramites"],
  successMessage: "Trámites creados.",
});

export const estadosSecundariosAction = makeFormAction({
  schema: estadosSecundariosSchema,
  handler: (data) => actualizarEstadosSecundarios(data),
  revalidate: "/proyectos",
  successMessage: "Estados de segundo plano actualizados.",
});

export const enteroPagadoAction = makeFormAction({
  schema: enteroPagadoSchema,
  handler: (data) => marcarEnteroPagado(data),
  revalidate: "/proyectos",
  successMessage: "Entero actualizado.",
});

export const createEventoAction = makeFormAction({
  schema: eventoSchema,
  handler: (data, { userId }) => createEvento(data, userId),
  revalidate: "/proyectos",
  successMessage: "Evento registrado.",
});

export const deleteEventoAction = makeFormAction({
  schema: idOnlySchema,
  handler: ({ id }) => deleteEvento(id),
  revalidate: "/proyectos",
  successMessage: "Evento eliminado.",
});
