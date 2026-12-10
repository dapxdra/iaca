"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { ayudaContent } from "@/config/site";
import { FormDialog } from "@/components/ui/dialog";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { createTramiteAction, updateTramiteAction } from "./actions";
import type { Tramite, TramitePadreOption } from "@/services/tramites.service";
import { TRAMITE_LABEL } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import {
  TRAMITE_TIPOS,
  TRAMITE_TIPO_LABEL,
  estadoSecundarioDeTramite,
  estadosDeTramite,
  type TramiteTipo,
} from "@/lib/proyecto-flujo";

export function TramiteDialog({
  proyectos,
  subproyectos,
  padres,
  tramite,
  tieneSubtramites = false,
}: {
  proyectos: { id: string; codigo: string; nombre: string }[];
  subproyectos: { id: string; proyecto_id: string; nombre: string }[];
  padres: TramitePadreOption[];
  tramite?: Tramite;
  /** Si ya tiene sub-trámites no puede ser sub-trámite de otro (un solo nivel). */
  tieneSubtramites?: boolean;
}) {
  const isEdit = Boolean(tramite);
  const [proyectoId, setProyectoId] = useState(tramite?.proyecto_id ?? "");
  const [subproyectoId, setSubproyectoId] = useState(tramite?.subproyecto_id ?? "");
  const [tipo, setTipo] = useState<TramiteTipo | "">(tramite?.tipo_tramite ?? "");
  // Visados, mantenimiento y apelación tienen sus propios estados (Pendiente,
  // Enviado, Aprobado, Rechazado).
  const estados = estadosDeTramite(tipo || "plano_catastrado");
  const estadoInicial =
    tramite && estados.includes(tramite.estado) ? tramite.estado : "pendiente";
  const opcionesSub = subproyectos.filter((s) => s.proyecto_id === proyectoId);
  // Un sub-trámite es del mismo proyecto y subproyecto que su padre (0017_...).
  const opcionesPadre = padres.filter(
    (t) =>
      t.id !== tramite?.id &&
      t.proyecto_id === proyectoId &&
      (t.subproyecto_id ?? "") === subproyectoId
  );

  return (
    <FormDialog
      dataCy={isEdit ? `tramite-edit-${tramite!.id}` : "tramite-new"}
      triggerLabel={
        isEdit ? (
          <>
            {/* Solo el lápiz en celular: con el texto, la columna de acciones
                le quitaba a la fila el lugar del cambio de estado. */}
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Editar</span>
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" /> Nuevo trámite
          </>
        )
      }
      triggerVariant={isEdit ? "secondary" : "primary"}
      triggerSize="sm"
      title={isEdit ? "Editar trámite" : "Nuevo trámite"}
      description="Registro manual del envío a una entidad y su seguimiento."
    >
      {(close) => (
        <ActionForm
          action={isEdit ? updateTramiteAction : createTramiteAction}
          onDone={close}
          toastTitle="Trámite"
          submitLabel={isEdit ? "Guardar cambios" : "Registrar"}
          dataCy="tramite-form"
        >
          {(errors) => (
            <>
              {isEdit && <input type="hidden" name="id" value={tramite!.id} />}

              <Field label="Proyecto" htmlFor="t-proyecto" required error={errors.proyecto_id}>
                <Select
                  id="t-proyecto"
                  name="proyecto_id"
                  required
                  value={proyectoId}
                  onChange={(e) => {
                    setProyectoId(e.target.value);
                    setSubproyectoId("");
                  }}
                  data-cy="tramite-proyecto"
                >
                  <option value="" disabled>
                    Seleccioná un proyecto…
                  </option>
                  {proyectos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} · {p.nombre}
                    </option>
                  ))}
                </Select>
              </Field>

              {opcionesSub.length > 0 && (
                <Field
                  label="Subproyecto"
                  htmlFor="t-subproyecto"
                  error={errors.subproyecto_id}
                >
                  <Select
                    id="t-subproyecto"
                    name="subproyecto_id"
                    value={subproyectoId}
                    onChange={(e) => setSubproyectoId(e.target.value)}
                    data-cy="tramite-subproyecto"
                  >
                    <option value="">Todo el proyecto</option>
                    {opcionesSub.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {!tieneSubtramites && opcionesPadre.length > 0 && (
                <Field
                  label="Necesario para"
                  htmlFor="t-padre"
                  ayuda={ayudaContent.formularios.necesarioPara}
                  error={errors.tramite_padre_id}
                >
                  {/* `key`: al cambiar de proyecto o subproyecto se reinicia,
                      así no queda elegido un trámite de otro. */}
                  <Select
                    key={`${proyectoId}|${subproyectoId}`}
                    id="t-padre"
                    name="tramite_padre_id"
                    defaultValue={
                      opcionesPadre.some((t) => t.id === tramite?.tramite_padre_id)
                        ? tramite!.tramite_padre_id!
                        : ""
                    }
                    data-cy="tramite-padre"
                  >
                    <option value="">Ninguno (trámite principal)</option>
                    {opcionesPadre.map((t) => (
                      <option key={t.id} value={t.id}>
                        {TRAMITE_TIPO_LABEL[t.tipo_tramite]} · {t.entidad}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Entidad" htmlFor="t-entidad" required error={errors.entidad}>
                  <Input
                    id="t-entidad"
                    name="entidad"
                    placeholder="Catastro Nacional, Muni…"
                    defaultValue={tramite?.entidad ?? ""}
                    required
                  />
                </Field>
                <Field label="Tipo de trámite" htmlFor="t-tipo" required error={errors.tipo_tramite}>
                  <Select
                    id="t-tipo"
                    name="tipo_tramite"
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as TramiteTipo)}
                    required
                    data-cy="tramite-tipo"
                  >
                    <option value="" disabled>
                      Seleccioná un tipo…
                    </option>
                    {TRAMITE_TIPOS.map((t) => (
                      <option key={t} value={t}>
                        {TRAMITE_TIPO_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="N.º de expediente"
                  htmlFor="t-exp"
                  error={errors.numero_expediente}
                >
                  <Input
                    id="t-exp"
                    name="numero_expediente"
                    defaultValue={tramite?.numero_expediente ?? ""}
                  />
                </Field>
                <Field
                  label="Estado"
                  htmlFor="t-estado"
                  ayuda={ayudaContent.formularios.estadoTramite}
                  required
                  error={errors.estado}
                >
                  {/* `key`: al pasar de trámite principal a visado (o al revés)
                      cambian los estados posibles y se reinicia la elección. */}
                  <Select
                    key={tipo && estadoSecundarioDeTramite(tipo) ? "visado" : "principal"}
                    id="t-estado"
                    name="estado"
                    defaultValue={estadoInicial}
                    data-cy="tramite-estado"
                  >
                    {estados.map((e) => (
                      <option key={e} value={e}>
                        {TRAMITE_LABEL[e]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Fecha de envío" htmlFor="t-envio" error={errors.fecha_envio}>
                  <Input
                    id="t-envio"
                    name="fecha_envio"
                    type="date"
                    defaultValue={tramite?.fecha_envio ?? ""}
                  />
                </Field>
                {/* Solo lectura: la sella la base con cada cambio guardado
                    (0021_...). Mismo alto que un campo para alinear con Envío. */}
                <Field
                  label="Última revisión"
                  htmlFor="t-rev"
                  ayuda={ayudaContent.formularios.ultimaRevision}
                >
                  <output
                    id="t-rev"
                    data-cy="tramite-ultima-revision"
                    className="flex items-center rounded-md border border-dashed border-border bg-surface-sunken px-3 py-2.5 text-body text-muted-foreground"
                  >
                    {isEdit ? formatDate(tramite!.fecha_ultima_revision) : "Hoy, al registrar"}
                  </output>
                </Field>
              </div>

              <Field label="Notas" htmlFor="t-notas" error={errors.notas}>
                <Textarea id="t-notas" name="notas" defaultValue={tramite?.notas ?? ""} />
              </Field>
            </>
          )}
        </ActionForm>
      )}
    </FormDialog>
  );
}
