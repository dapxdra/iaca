"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { formatDate } from "@/lib/format";
import { DateRangeFilter } from "../_components/date-range-filter";
import { FilterSelect } from "../_components/filter-select";

/** Filtros que limpia "Limpiar". La búsqueda tiene su propia X y agrupar no es un filtro. */
const FILTROS = ["proyecto", "evento", "trabajador", "desde", "hasta"];

const VISTAS = [
  { valor: "", label: "Lista" },
  { valor: "proyecto", label: "Por proyecto" },
];

/**
 * Proyecto, evento, trabajador, rango de fechas y agrupación, en la URL; el
 * listado (server) los lee. El evento solo se ofrece con un proyecto elegido:
 * sin él la lista mezclaría eventos de todos los proyectos.
 */
export function BitacoraFilters({
  proyectos,
  eventos,
  trabajadores,
}: {
  proyectos: { id: string; codigo: string; nombre: string }[];
  eventos: { id: string; proyecto_id: string; fecha: string; descripcion: string }[];
  /** Para campo, solo él mismo (ver la página): no puede leer otros perfiles. */
  trabajadores: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const proyecto = searchParams.get("proyecto") ?? "";
  const evento = searchParams.get("evento") ?? "";
  const trabajador = searchParams.get("trabajador") ?? "";
  const agrupar = searchParams.get("agrupar") === "proyecto" ? "proyecto" : "";
  const hasFilters = FILTROS.some((k) => searchParams.get(k));
  const eventosDelProyecto = proyecto ? eventos.filter((e) => e.proyecto_id === proyecto) : [];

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
        aria-label="Filtrar por proyecto"
        data-cy="bitacora-filter-proyecto"
        value={proyecto}
        // Un evento es de un solo proyecto: al cambiar de proyecto ya no aplica.
        onChange={(e) => update({ proyecto: e.target.value, evento: "" })}
        className="max-w-64"
      >
        <option value="">Todos los proyectos</option>
        {proyectos.map((p) => (
          <option key={p.id} value={p.id}>
            {p.codigo} · {p.nombre}
          </option>
        ))}
      </FilterSelect>

      {eventosDelProyecto.length > 0 && (
        <FilterSelect
          aria-label="Filtrar por evento o indicación"
          data-cy="bitacora-filter-evento"
          value={evento}
          onChange={(e) => update({ evento: e.target.value })}
          className="max-w-64"
        >
          <option value="">Todos los eventos</option>
          {eventosDelProyecto.map((e) => (
            <option key={e.id} value={e.id}>
              {formatDate(e.fecha)} · {e.descripcion}
            </option>
          ))}
        </FilterSelect>
      )}

      {trabajadores.length > 0 && (
        <FilterSelect
          aria-label="Filtrar por trabajador"
          data-cy="bitacora-filter-trabajador"
          value={trabajador}
          onChange={(e) => update({ trabajador: e.target.value })}
        >
          <option value="">Todos los trabajadores</option>
          {trabajadores.map((t) => (
            <option key={t.id} value={t.id}>
              {t.full_name}
            </option>
          ))}
        </FilterSelect>
      )}

      <DateRangeFilter dataCy="bitacora" clearable={false} />

      {hasFilters && (
        <button
          type="button"
          onClick={() => update(Object.fromEntries(FILTROS.map((k) => [k, ""])))}
          data-cy="bitacora-filter-clear"
          className="inline-flex animate-fade-in items-center gap-1 rounded-md px-2 py-2 text-small font-medium text-muted-foreground transition-colors hover:text-foreground focus-ring"
        >
          <X className="h-3.5 w-3.5" /> Limpiar
        </button>
      )}

      {/* Misma forma que el selector de vista de Trámites. */}
      <div
        className="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface-raised p-0.5 shadow-xs"
        role="group"
        aria-label="Agrupar entradas"
      >
        {VISTAS.map((v) => (
          <button
            key={v.valor || "lista"}
            type="button"
            onClick={() => update({ agrupar: v.valor })}
            aria-pressed={agrupar === v.valor}
            data-cy={`bitacora-vista-${v.valor || "lista"}`}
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
