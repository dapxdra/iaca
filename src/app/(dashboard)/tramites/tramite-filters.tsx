"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { TRAMITE_LABEL } from "@/components/ui/badge";
import { TRAMITE_ESTADOS, TRAMITE_TIPOS, TRAMITE_TIPO_LABEL } from "@/lib/proyecto-flujo";
import { DateRangeFilter } from "../_components/date-range-filter";
import { FilterSelect } from "../_components/filter-select";

/** Filtros que limpia "Limpiar". La búsqueda tiene su propia X y agrupar no es un filtro. */
const FILTROS = ["estado", "tipo", "desde", "hasta"];

const VISTAS = [
  { valor: "", label: "Lista" },
  { valor: "proyecto", label: "Por proyecto" },
];

/**
 * Estado, tipo, rango de envío y agrupación, en la URL; la tabla (server) los
 * lee. Los valores de los grupos ("en_curso", "terminados", "visados") los
 * interpreta `filtrarTramites` (tramites.service.ts).
 */
export function TramiteFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const estado = searchParams.get("estado") ?? "";
  const tipo = searchParams.get("tipo") ?? "";
  const agrupar = searchParams.get("agrupar") === "proyecto" ? "proyecto" : "";
  const hasFilters = FILTROS.some((k) => searchParams.get(k));

  function update(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect
        aria-label="Filtrar por estado"
        data-cy="tramites-filter-estado"
        value={estado}
        onChange={(e) => update({ estado: e.target.value })}
      >
        <option value="">Todos los estados</option>
        <option value="en_curso">En curso</option>
        <option value="terminados">Terminados</option>
        <optgroup label="Estado">
          {TRAMITE_ESTADOS.map((e) => (
            <option key={e} value={e}>
              {TRAMITE_LABEL[e]}
            </option>
          ))}
        </optgroup>
      </FilterSelect>

      <FilterSelect
        aria-label="Filtrar por tipo de trámite"
        data-cy="tramites-filter-tipo"
        value={tipo}
        onChange={(e) => update({ tipo: e.target.value })}
      >
        <option value="">Todos los tipos</option>
        <option value="visados">Todos los visados</option>
        <optgroup label="Tipo">
          {TRAMITE_TIPOS.map((t) => (
            <option key={t} value={t}>
              {TRAMITE_TIPO_LABEL[t]}
            </option>
          ))}
        </optgroup>
      </FilterSelect>

      <DateRangeFilter dataCy="tramites" label="fecha de envío" clearable={false} />

      {hasFilters && (
        <button
          type="button"
          onClick={() => update(Object.fromEntries(FILTROS.map((k) => [k, ""])))}
          data-cy="tramites-filter-clear"
          className="inline-flex animate-fade-in items-center gap-1 rounded-md px-2 py-2 text-small font-medium text-muted-foreground transition-colors hover:text-foreground focus-ring"
        >
          <X className="h-3.5 w-3.5" /> Limpiar
        </button>
      )}

      {/* Misma forma que el selector de umbral del panel de alertas. */}
      <div
        className="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface-raised p-0.5 shadow-xs"
        role="group"
        aria-label="Agrupar trámites"
      >
        {VISTAS.map((v) => (
          <button
            key={v.valor || "lista"}
            type="button"
            onClick={() => update({ agrupar: v.valor })}
            aria-pressed={agrupar === v.valor}
            data-cy={`tramites-vista-${v.valor || "lista"}`}
            className={`cursor-pointer rounded-[4px] px-2.5 py-1.5 text-small font-medium transition-colors focus-ring ${
              agrupar === v.valor
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}
