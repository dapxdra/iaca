import { Check } from "lucide-react";
import { ESTADO_FLOW, type ProyectoEstado } from "@/lib/proyecto-flujo";
import { PROYECTO_LABEL } from "@/components/ui/badge";

/**
 * Etapas del proyecto, con las terminadas marcadas y la actual resaltada. Lo
 * usan la ficha interna y la del portal del cliente.
 *
 * Una columna por etapa desde md (círculo arriba, nombre abajo) y una lista
 * vertical en celulares: como fila que se parte en varias líneas, los
 * conectores quedaban colgando al final de cada línea.
 */
export function ProyectoEtapas({ estado, dataCy }: { estado: ProyectoEstado; dataCy: string }) {
  const estadoIdx = ESTADO_FLOW.indexOf(estado);
  const cancelado = estado === "cancelado";
  const cerrado = estado === "cerrado";

  return (
    <ol data-cy={dataCy} className="grid grid-cols-1 gap-y-3 md:grid-cols-7 md:gap-y-0">
      {ESTADO_FLOW.map((e, i) => {
        const done = !cancelado && (cerrado || i < estadoIdx);
        const current = !cancelado && !cerrado && i === estadoIdx;
        return (
          <li
            key={e}
            aria-current={current ? "step" : undefined}
            className="relative flex items-center gap-2.5 md:flex-col md:gap-2 md:px-1 md:text-center"
          >
            {/* Conector con la etapa anterior: vertical hasta md, horizontal
                después, dejando 8 px de aire a cada círculo. */}
            {i > 0 && (
              <span
                className={`absolute -top-3 left-3 h-3 w-px -translate-x-1/2 md:top-3 md:right-[calc(50%+1.25rem)] md:left-[calc(-50%+1.25rem)] md:h-px md:w-auto md:translate-x-0 ${
                  done || current ? "bg-accent" : "bg-border"
                }`}
                aria-hidden="true"
              />
            )}
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[0.75rem] font-semibold transition-colors ${
                done
                  ? "border-accent bg-accent text-accent-foreground"
                  : current
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border bg-surface-sunken text-muted-foreground"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span
              className={`text-small font-medium ${
                done || current ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {PROYECTO_LABEL[e]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
