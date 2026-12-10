"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { PROYECTO_LABEL } from "@/components/ui/badge";
import { ESTADO_FLOW } from "@/lib/proyecto-flujo";
import { DateRangeFilter } from "../_components/date-range-filter";
import { FilterSelect } from "../_components/filter-select";

const ESTADOS = [...ESTADO_FLOW, "cerrado", "cancelado"] as const;

/** Selects de estado y zona y rango de fecha de inicio que escriben en la URL; el listado (server) los lee. */
export function ProyectoFilters({ zonas }: { zonas: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const estado = searchParams.get("estado") ?? "";
  const zona = searchParams.get("zona") ?? "";
  const hasFilters = Boolean(
    estado || zona || searchParams.get("desde") || searchParams.get("hasta")
  );

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function clearAll() {
    const params = new URLSearchParams(searchParams);
    params.delete("estado");
    params.delete("zona");
    params.delete("desde");
    params.delete("hasta");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect
        aria-label="Filtrar por estado"
        data-cy="proyectos-filter-estado"
        value={estado}
        onChange={(e) => setParam("estado", e.target.value)}
      >
        <option value="">Todos los estados</option>
        {ESTADOS.map((e) => (
          <option key={e} value={e}>
            {PROYECTO_LABEL[e]}
          </option>
        ))}
      </FilterSelect>

      <FilterSelect
        aria-label="Filtrar por zona"
        data-cy="proyectos-filter-zona"
        value={zona}
        onChange={(e) => setParam("zona", e.target.value)}
      >
        <option value="">Todas las zonas</option>
        {zonas.map((z) => (
          <option key={z} value={z}>
            {z}
          </option>
        ))}
      </FilterSelect>

      <DateRangeFilter dataCy="proyectos" label="fecha de inicio" clearable={false} />

      {hasFilters && (
        <button
          type="button"
          onClick={clearAll}
          data-cy="proyectos-filter-clear"
          className="inline-flex animate-fade-in items-center gap-1 rounded-md px-2 py-2 text-small font-medium text-muted-foreground transition-colors hover:text-foreground focus-ring"
        >
          <X className="h-3.5 w-3.5" /> Limpiar
        </button>
      )}
    </div>
  );
}
