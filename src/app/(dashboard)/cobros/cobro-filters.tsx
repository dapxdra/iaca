"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import type { EstadoCobro } from "@/services/cobros.service";
import { DateRangeFilter } from "../_components/date-range-filter";
import { FilterSelect } from "../_components/filter-select";

const ESTADOS_COBRO: Record<EstadoCobro, string> = {
  pendiente: "Con saldo pendiente",
  al_dia: "Pagados al día",
  sin_monto: "Sin monto definido",
};

/** Selects de estado de cobro y cliente y rango de último pago que escriben en la URL; el listado (server) los lee. */
export function CobroFilters({ clientes }: { clientes: { id: string; nombre: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const estado = searchParams.get("estado") ?? "";
  const cliente = searchParams.get("cliente") ?? "";
  const hasFilters = Boolean(
    estado || cliente || searchParams.get("desde") || searchParams.get("hasta")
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
    params.delete("cliente");
    params.delete("desde");
    params.delete("hasta");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect
        aria-label="Filtrar por estado de cobro"
        data-cy="cobros-filter-estado"
        value={estado}
        onChange={(e) => setParam("estado", e.target.value)}
      >
        <option value="">Todos los estados</option>
        {Object.entries(ESTADOS_COBRO).map(([valor, label]) => (
          <option key={valor} value={valor}>
            {label}
          </option>
        ))}
      </FilterSelect>

      <FilterSelect
        aria-label="Filtrar por cliente"
        data-cy="cobros-filter-cliente"
        value={cliente}
        onChange={(e) => setParam("cliente", e.target.value)}
        className="max-w-56"
      >
        <option value="">Todos los clientes</option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </FilterSelect>

      <DateRangeFilter dataCy="cobros" label="último pago" clearable={false} />

      {hasFilters && (
        <button
          type="button"
          onClick={clearAll}
          data-cy="cobros-filter-clear"
          className="inline-flex animate-fade-in items-center gap-1 rounded-md px-2 py-2 text-small font-medium text-muted-foreground transition-colors hover:text-foreground focus-ring"
        >
          <X className="h-3.5 w-3.5" /> Limpiar
        </button>
      )}
    </div>
  );
}
