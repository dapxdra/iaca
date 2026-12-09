"use client";

import { useState } from "react";
import { FilePlus2 } from "lucide-react";
import { FormDialog } from "@/components/ui/dialog";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Select } from "@/components/ui/field";
import { tramitesSugeridos } from "@/lib/proyecto-flujo";
import { agregarTramitesAction } from "../actions";
import { TramitesPicker } from "./tramites-picker";

/**
 * Agrega trámites (con sus visados) a un proyecto ya creado. Con
 * `subproyecto` fijo, se usa desde la fila del subproyecto; sin él, desde la
 * sección Trámites del proyecto, con un select para elegir a qué van.
 */
export function AgregarTramitesDialog({
  proyectoId,
  canton,
  tipoServicio,
  subproyectos = [],
  subproyecto,
}: {
  proyectoId: string;
  canton: string | null;
  tipoServicio: string | null;
  subproyectos?: { id: string; nombre: string }[];
  subproyecto?: { id: string; nombre: string };
}) {
  const [altas, setAltas] = useState(0);
  const dataCy = subproyecto ? `subproyecto-tramites-${subproyecto.id}` : "proyecto-tramites-new";

  return (
    <FormDialog
      dataCy={dataCy}
      triggerLabel={
        <>
          <FilePlus2 className="h-4 w-4" /> {subproyecto ? "Trámites" : "Agregar trámites"}
        </>
      }
      triggerVariant={subproyecto ? "ghost" : "secondary"}
      triggerSize="sm"
      title={subproyecto ? `Trámites de ${subproyecto.nombre}` : "Agregar trámites"}
      description="Elegí los trámites y los visados que necesita cada uno. Se crean en Pendiente."
    >
      {(close) => (
        <ActionForm
          action={agregarTramitesAction}
          onDone={() => {
            setAltas((n) => n + 1);
            close();
          }}
          toastTitle="Trámites"
          submitLabel="Crear trámites"
          dataCy={`${dataCy}-form`}
        >
          {(errors) => (
            <>
              <input type="hidden" name="proyecto_id" value={proyectoId} />
              {subproyecto ? (
                <input type="hidden" name="subproyecto_id" value={subproyecto.id} />
              ) : (
                subproyectos.length > 0 && (
                  <Field label="Para" htmlFor={`${dataCy}-sub`} error={errors.subproyecto_id}>
                    <Select
                      id={`${dataCy}-sub`}
                      name="subproyecto_id"
                      defaultValue=""
                      data-cy={`${dataCy}-subproyecto`}
                    >
                      <option value="">Todo el proyecto</option>
                      {subproyectos.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nombre}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )
              )}
              <TramitesPicker
                key={altas}
                sugeridos={tramitesSugeridos(tipoServicio)}
                canton={canton}
                errors={errors}
                idPrefix={dataCy}
              />
            </>
          )}
        </ActionForm>
      )}
    </FormDialog>
  );
}
