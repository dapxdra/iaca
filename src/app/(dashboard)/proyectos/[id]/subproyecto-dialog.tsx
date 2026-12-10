"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { FormDialog } from "@/components/ui/dialog";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Textarea } from "@/components/ui/field";
import { subproyectoTramiteDefaults } from "@/config/site";
import { tramitesSugeridos } from "@/lib/proyecto-flujo";
import { createSubproyectoAction, updateSubproyectoAction } from "../actions";
import { TramitesPicker } from "./tramites-picker";

/**
 * Editar nombre y descripción. Va aparte del alta: el alta además crea los
 * trámites; acá eso lo hace "Agregar trámites" y el estado, su propio control.
 */
export function EditarSubproyectoDialog({
  subproyecto,
}: {
  subproyecto: { id: string; nombre: string; descripcion: string | null };
}) {
  const s = subproyecto;
  return (
    <FormDialog
      dataCy={`subproyecto-edit-${s.id}`}
      triggerLabel={
        <>
          <Pencil className="h-4 w-4" /> Editar
        </>
      }
      triggerVariant="secondary"
      triggerSize="sm"
      title="Editar subproyecto"
      description="El estado se cambia desde la fila del subproyecto."
    >
      {(close) => (
        <ActionForm
          action={updateSubproyectoAction}
          onDone={close}
          toastTitle="Subproyecto"
          submitLabel="Guardar cambios"
          dataCy={`subproyecto-edit-form-${s.id}`}
        >
          {(errors) => (
            <>
              <input type="hidden" name="id" value={s.id} />
              <Field label="Nombre" htmlFor={`sp-nombre-${s.id}`} required error={errors.nombre}>
                <Input id={`sp-nombre-${s.id}`} name="nombre" defaultValue={s.nombre} required />
              </Field>
              <Field label="Descripción" htmlFor={`sp-desc-${s.id}`} error={errors.descripcion}>
                <Textarea
                  id={`sp-desc-${s.id}`}
                  name="descripcion"
                  defaultValue={s.descripcion ?? ""}
                />
              </Field>
            </>
          )}
        </ActionForm>
      )}
    </FormDialog>
  );
}

export function SubproyectoDialog({
  proyectoId,
  canton,
  tipoServicio,
}: {
  proyectoId: string;
  canton: string | null;
  tipoServicio: string | null;
}) {
  const [necesitaTramite, setNecesitaTramite] = useState(false);
  // Cambia en cada alta para que el selector vuelva a los sugeridos.
  const [altas, setAltas] = useState(0);

  return (
    <FormDialog
      dataCy="subproyecto-new"
      triggerLabel={
        <>
          <Plus className="h-4 w-4" /> Agregar subproyecto
        </>
      }
      triggerVariant="secondary"
      triggerSize="sm"
      title="Nuevo subproyecto"
      description="Etapa o finca dentro de este proyecto, con su propio avance."
    >
      {(close) => (
        <ActionForm
          action={createSubproyectoAction}
          onDone={() => {
            setNecesitaTramite(false);
            setAltas((n) => n + 1);
            close();
          }}
          toastTitle="Subproyecto"
          submitLabel="Agregar"
          dataCy="subproyecto-form"
        >
          {(errors) => (
            <>
              <input type="hidden" name="proyecto_id" value={proyectoId} />
              <Field label="Nombre" htmlFor="sp-nombre" required error={errors.nombre}>
                <Input id="sp-nombre" name="nombre" required />
              </Field>
              <Field label="Descripción" htmlFor="sp-desc" error={errors.descripcion}>
                <Textarea id="sp-desc" name="descripcion" />
              </Field>

              <label className="flex cursor-pointer items-center gap-2.5 text-small font-medium text-foreground">
                <input
                  type="checkbox"
                  name="necesita_tramite"
                  checked={necesitaTramite}
                  onChange={(e) => setNecesitaTramite(e.target.checked)}
                  data-cy="subproyecto-necesita-tramite"
                  className="h-4 w-4 cursor-pointer accent-[var(--primary)]"
                />
                Necesita trámite
              </label>

              {necesitaTramite && (
                <div className="flex animate-fade-in flex-col gap-3 rounded-md border border-border bg-surface-sunken p-4">
                  <TramitesPicker
                    key={altas}
                    sugeridos={tramitesSugeridos(tipoServicio)}
                    canton={canton}
                    errors={errors}
                    idPrefix="subproyecto"
                  />
                  <p className="text-small text-muted-foreground">{subproyectoTramiteDefaults.hint}</p>
                </div>
              )}
            </>
          )}
        </ActionForm>
      )}
    </FormDialog>
  );
}
