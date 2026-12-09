"use client";

import { useState } from "react";
import { CornerDownRight } from "lucide-react";
import { Ayuda } from "@/components/ui/ayuda";
import { ayudaContent } from "@/config/site";
import { Input } from "@/components/ui/field";
import {
  TRAMITE_TIPOS_PRINCIPALES,
  TRAMITE_TIPOS_VISADO,
  TRAMITE_TIPO_LABEL,
  VISADOS_SUGERIDOS,
  entidadSugerida,
  type TramiteTipoPrincipal,
  type TramiteTipoVisado,
} from "@/lib/proyecto-flujo";

type Visado = { activo: boolean; entidad: string };
type Principal = { activo: boolean; entidad: string; visados: Record<TramiteTipoVisado, Visado> };
type Seleccion = Record<TramiteTipoPrincipal, Principal>;

function inicial(sugeridos: readonly TramiteTipoPrincipal[], canton?: string | null): Seleccion {
  return Object.fromEntries(
    TRAMITE_TIPOS_PRINCIPALES.map((p) => {
      const activo = sugeridos.includes(p);
      const visados = Object.fromEntries(
        TRAMITE_TIPOS_VISADO.map((v) => [
          v,
          { activo: activo && VISADOS_SUGERIDOS[p].includes(v), entidad: entidadSugerida(v, canton) },
        ])
      ) as Record<TramiteTipoVisado, Visado>;
      return [p, { activo, entidad: entidadSugerida(p, canton), visados }];
    })
  ) as Seleccion;
}

/**
 * Elige uno o varios trámites y, debajo de cada uno, los visados que necesita.
 * Arranca con los sugeridos para el tipo de servicio del proyecto y sus
 * visados habituales ya marcados; la entidad se precarga según el tipo.
 *
 * Todo viaja como JSON en el campo oculto `tramites` (ver
 * `seleccionTramitesSchema`). Las entidades no tienen `name`, pero sí
 * `required`: el navegador igual impide enviar con una vacía.
 */
export function TramitesPicker({
  sugeridos,
  canton,
  errors,
  idPrefix,
}: {
  sugeridos: readonly TramiteTipoPrincipal[];
  canton?: string | null;
  errors: Record<string, string | undefined>;
  idPrefix: string;
}) {
  const [sel, setSel] = useState(() => inicial(sugeridos, canton));

  const elegidos = TRAMITE_TIPOS_PRINCIPALES.filter((p) => sel[p].activo).map((p) => ({
    tipo: p,
    entidad: sel[p].entidad,
    visados: TRAMITE_TIPOS_VISADO.filter((v) => sel[p].visados[v].activo).map((v) => ({
      tipo: v,
      entidad: sel[p].visados[v].entidad,
    })),
  }));
  const totalVisados = elegidos.reduce((n, t) => n + t.visados.length, 0);
  const error = Object.entries(errors).find(([k]) => k.startsWith("tramites"))?.[1];

  function togglePrincipal(p: TramiteTipoPrincipal, activo: boolean) {
    setSel((s) => {
      const visados = { ...s[p].visados };
      // Al marcarlo se proponen sus visados habituales; al desmarcarlo se limpian.
      for (const v of TRAMITE_TIPOS_VISADO) {
        visados[v] = { ...visados[v], activo: activo && VISADOS_SUGERIDOS[p].includes(v) };
      }
      return { ...s, [p]: { ...s[p], activo, visados } };
    });
  }

  function setVisado(p: TramiteTipoPrincipal, v: TramiteTipoVisado, cambio: Partial<Visado>) {
    setSel((s) => ({
      ...s,
      [p]: { ...s[p], visados: { ...s[p].visados, [v]: { ...s[p].visados[v], ...cambio } } },
    }));
  }

  return (
    <fieldset className="flex flex-col gap-3" data-cy={`${idPrefix}-tramites`}>
      <legend className="mb-1.5 flex items-center gap-1.5 text-small font-medium text-foreground">
        <span>
          Trámites <span className="text-danger">*</span>
        </span>
        <Ayuda
          texto={ayudaContent.formularios.tramitesSubproyecto}
          titulo="Trámites"
          dataCy={`${idPrefix}-tramites`}
        />
      </legend>
      <input type="hidden" name="tramites" value={JSON.stringify(elegidos)} />

      {TRAMITE_TIPOS_PRINCIPALES.map((p) => {
        const item = sel[p];
        const entidadId = `${idPrefix}-${p}-entidad`;
        return (
          <div
            key={p}
            className={`rounded-md border px-3 py-2.5 transition-colors duration-150 ${
              item.activo ? "border-accent/40 bg-accent/5" : "border-border bg-surface-raised"
            }`}
          >
            <label className="flex cursor-pointer items-center gap-2.5 text-body font-medium text-foreground">
              <input
                type="checkbox"
                checked={item.activo}
                onChange={(e) => togglePrincipal(p, e.target.checked)}
                data-cy={`${idPrefix}-tramite-${p}`}
                className="h-4 w-4 cursor-pointer accent-[var(--primary)]"
              />
              {TRAMITE_TIPO_LABEL[p]}
            </label>

            {item.activo && (
              <div className="mt-3 flex animate-fade-in flex-col gap-3 pl-6">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={entidadId} className="text-small text-muted-foreground">
                    Entidad
                  </label>
                  <Input
                    id={entidadId}
                    value={item.entidad}
                    onChange={(e) =>
                      setSel((s) => ({ ...s, [p]: { ...s[p], entidad: e.target.value } }))
                    }
                    placeholder="Ej.: MOPT, INVU, Municipalidad…"
                    required
                    minLength={2}
                    data-cy={`${idPrefix}-tramite-${p}-entidad`}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-small text-muted-foreground">Visados que necesita</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {TRAMITE_TIPOS_VISADO.map((v) => (
                      <label
                        key={v}
                        className="flex cursor-pointer items-center gap-1.5 text-small text-foreground"
                      >
                        <input
                          type="checkbox"
                          checked={item.visados[v].activo}
                          onChange={(e) => setVisado(p, v, { activo: e.target.checked })}
                          data-cy={`${idPrefix}-tramite-${p}-${v}`}
                          className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)]"
                        />
                        {TRAMITE_TIPO_LABEL[v]}
                      </label>
                    ))}
                  </div>

                  {TRAMITE_TIPOS_VISADO.filter((v) => item.visados[v].activo).map((v) => {
                    const id = `${idPrefix}-${p}-${v}-entidad`;
                    return (
                      <div key={v} className="flex animate-fade-in items-center gap-2">
                        <CornerDownRight
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <label htmlFor={id} className="w-36 shrink-0 text-small text-foreground">
                          {TRAMITE_TIPO_LABEL[v]}
                        </label>
                        <Input
                          id={id}
                          value={item.visados[v].entidad}
                          onChange={(e) => setVisado(p, v, { entidad: e.target.value })}
                          placeholder="Entidad"
                          required
                          minLength={2}
                          className="py-1.5"
                          data-cy={`${idPrefix}-tramite-${p}-${v}-entidad`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {error ? (
        <p role="alert" className="text-small font-medium text-danger" data-cy={`${idPrefix}-tramites-error`}>
          {error}
        </p>
      ) : (
        <p className="text-small text-muted-foreground" aria-live="polite">
          {elegidos.length === 0
            ? "Elegí al menos un trámite."
            : `Se ${elegidos.length + totalVisados === 1 ? "creará 1 trámite" : `crearán ${elegidos.length + totalVisados} trámites`} en Pendiente` +
              (totalVisados > 0
                ? ` (${totalVisados === 1 ? "1 visado" : `${totalVisados} visados`} enlazados a su trámite).`
                : ".")}
        </p>
      )}
    </fieldset>
  );
}
