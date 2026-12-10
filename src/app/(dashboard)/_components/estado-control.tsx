"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Ayuda } from "@/components/ui/ayuda";
import { useToast } from "@/components/ui/toast";
import { idleFormState, type FormState } from "@/lib/form";
import { todayISO } from "@/lib/format";
import { PROYECTO_LABEL, SUBPROYECTO_LABEL, TRAMITE_LABEL } from "@/components/ui/badge";
import {
  ESTADO_FLOW,
  esCorreccion,
  esCorreccionSubproyecto,
  estadosDeTramite,
  transicionesSubproyecto,
  transicionesValidas,
  type ProyectoEstado,
  type SubproyectoEstado,
  type TramiteEstado,
  type TramiteTipo,
} from "@/lib/proyecto-flujo";

type Flujo =
  | { flujo: "proyecto"; estadoActual: ProyectoEstado }
  | { flujo: "subproyecto"; estadoActual: SubproyectoEstado }
  | { flujo: "tramite"; estadoActual: TramiteEstado; tipo: TramiteTipo };

function opcionesDe(f: Flujo): {
  estados: string[];
  label: Record<string, string>;
  /** Si pasar a `hacia` cuenta como corrección (se marca en la opción). */
  corrige: (hacia: string) => boolean;
} {
  switch (f.flujo) {
    case "proyecto":
      return {
        estados: transicionesValidas(f.estadoActual),
        label: PROYECTO_LABEL,
        corrige: (hacia) => esCorreccion(ESTADO_FLOW, f.estadoActual, hacia),
      };
    case "subproyecto":
      return {
        estados: transicionesSubproyecto(f.estadoActual),
        label: SUBPROYECTO_LABEL,
        corrige: (hacia) => esCorreccionSubproyecto(f.estadoActual, hacia as SubproyectoEstado),
      };
    case "tramite":
      // Un trámite puede pasar a cualquier estado de su tipo: el orden real
      // lo marca la entidad, no un flujo fijo.
      return {
        estados: estadosDeTramite(f.tipo).filter((e) => e !== f.estadoActual),
        label: TRAMITE_LABEL,
        corrige: () => false,
      };
  }
}

/**
 * Control de cambio de estado de un proyecto, subproyecto o trámite. Solo
 * ofrece los estados válidos desde el actual (la lógica vive en
 * `lib/proyecto-flujo.ts` y se re-valida en el servidor); los retrocesos se
 * marcan como corrección. `bloqueos` trae, por estado destino, el motivo por
 * el que no se puede elegir (ej. cerrar, o pasar de Trámite a Entrega): esa
 * opción aparece deshabilitada y se muestra el motivo. Con
 * `pideFechaEntrega`, al elegir "cerrado" pide la fecha de entrega real; con
 * `pideFechaEnvio` (trámite sin envío), al salir de Pendiente pide la de
 * envío, con hoy precargado.
 */
export function EstadoControl({
  action,
  id,
  pideFechaEntrega = false,
  pideFechaEnvio = false,
  bloqueos = {},
  compact = false,
  ayuda,
  dataCy = "estado",
  ...flujo
}: Flujo & {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  pideFechaEntrega?: boolean;
  pideFechaEnvio?: boolean;
  bloqueos?: Partial<Record<string, string | null>>;
  /** Versión de una línea, sin etiqueta visible, para filas de una lista. */
  compact?: boolean;
  /** Texto del "(?)" junto a la etiqueta (solo en la versión no compacta). */
  ayuda?: string;
  dataCy?: string;
}) {
  const [state, formAction, pending] = useActionState(action, idleFormState);
  const [elegido, setElegido] = useState("");
  const toast = useToast();
  const handled = useRef<FormState | null>(null);
  const selectId = useId();
  const fechaId = useId();
  const { estados: opciones, label, corrige } = opcionesDe(flujo);
  // Tras aplicar, lo elegido pasa a ser el estado actual y deja de estar entre
  // las opciones: así el select vuelve solo a "Cambiar estado…".
  const destino = opciones.includes(elegido) ? elegido : "";
  const motivos = [
    ...new Set(opciones.map((e) => bloqueos[e]).filter((m): m is string => Boolean(m))),
  ];
  const fecha =
    destino === "cerrado" && pideFechaEntrega
      ? { name: "fecha_entrega_real", label: "Fecha de entrega real", inicial: undefined }
      : destino && destino !== "pendiente" && pideFechaEnvio
        ? { name: "fecha_envio", label: "Fecha de envío", inicial: todayISO() }
        : null;

  useEffect(() => {
    if (state === handled.current) return;
    handled.current = state;
    if (state.status === "success") {
      toast({ tone: "success", title: "Estado actualizado", description: state.message });
    } else if (state.status === "error") {
      toast({ tone: "error", title: "No se pudo cambiar", description: state.message });
    }
  }, [state, toast]);

  if (opciones.length === 0) {
    return compact ? null : (
      <p className="text-small text-muted-foreground">
        {flujo.flujo === "proyecto" ? "El proyecto" : "El subproyecto"} está en su estado final. No
        hay más cambios de estado.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {/* items-end: el select lleva la etiqueta encima, el botón no; así quedan
          alineados por abajo. Mismo alto que el botón (h-8 / h-10). */}
      {/* onSubmit y no `action={fn}`: con `action`, React 19 reinicia el
          formulario al terminar y el select mostraba la primera opción
          habilitada en vez de "Cambiar estado…" (o perdía lo elegido si el
          cambio fallaba). Mismo arreglo que `ActionForm`. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          startTransition(() => formAction(formData));
        }}
        data-cy={`${dataCy}-form`}
        // Compacto en escritorio ancho, select y botón siempre en una línea: en
        // una celda de tabla apretada el botón se bajaba y la fila crecía al
        // doble. Más angosto (tablet), o con la fecha a la vista, sí se parten
        // en vez de forzar scroll.
        className={`flex flex-wrap items-end ${compact ? `gap-2 ${fecha ? "" : "xl:flex-nowrap"}` : "gap-3"}`}
      >
        <input type="hidden" name="id" value={id} />
        {/* Compacto: el ancho va en el contenedor (con tope en el disponible)
            y el select lo llena. Con `max-w-full` en el select, el contenedor
            medía según su contenido y el select quedaba en 48 px. */}
        <div className={`flex min-w-0 flex-col gap-1.5 ${compact ? "w-48 max-w-full" : ""}`}>
          <div className={compact ? "contents" : "flex items-center gap-1.5"}>
            <label
              htmlFor={selectId}
              className={compact ? "sr-only" : "text-small font-medium text-foreground"}
            >
              Cambiar estado a
            </label>
            {ayuda && !compact && <Ayuda texto={ayuda} titulo="Cambiar estado" dataCy={dataCy} />}
          </div>
          <Select
            id={selectId}
            name="estado"
            value={destino}
            onChange={(e) => setElegido(e.target.value)}
            className={compact ? "h-8 py-0 pl-2.5 text-small" : "h-10 w-60 py-0"}
            data-cy={`${dataCy}-select`}
            required
          >
            <option value="" disabled>
              {compact ? "Cambiar estado…" : "Elegí…"}
            </option>
            {opciones.map((e) => (
              <option key={e} value={e} disabled={Boolean(bloqueos[e])}>
                {label[e]}
                {corrige(e) ? " (corrección)" : ""}
              </option>
            ))}
          </Select>
        </div>

        {fecha && (
          <div className={`flex min-w-0 animate-fade-in flex-col gap-1.5 ${compact ? "w-40 max-w-full" : ""}`}>
            <label
              htmlFor={fechaId}
              className={`font-medium text-foreground ${compact ? "text-[0.8125rem]" : "text-small"}`}
            >
              {fecha.label} *
            </label>
            <Input
              // `key`: al pasar de un destino que pide fecha a otro, se reinicia.
              key={fecha.name}
              id={fechaId}
              name={fecha.name}
              type="date"
              defaultValue={fecha.inicial}
              className={compact ? "h-8 py-0 pl-2.5 text-small" : "h-10 w-44 py-0"}
              data-cy={`${dataCy}-fecha`}
              required
            />
          </div>
        )}

        <Button
          type="submit"
          size={compact ? "sm" : undefined}
          loading={pending}
          disabled={!destino}
          data-cy={`${dataCy}-submit`}
        >
          Aplicar
        </Button>
      </form>

      {/* Compacto: `w-0 min-w-full` hace que el motivo no cuente para el ancho
          del control y se parta al ancho del select + botón. Si no, un motivo
          largo ensanchaba el control y empujaba la fila entera a otra línea. */}
      {motivos.map((m) => (
        <p
          key={m}
          className={`text-small text-warning ${compact ? "w-0 min-w-full" : ""}`}
          data-cy={`${dataCy}-bloqueo`}
        >
          {m}
        </p>
      ))}
    </div>
  );
}
