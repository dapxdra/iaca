const selectClass =
  "rounded-md border border-border bg-surface-raised px-3 py-2 text-small text-foreground shadow-xs " +
  "cursor-pointer appearance-none bg-[length:1.1em] bg-[right_0.55rem_center] bg-no-repeat pr-8 " +
  "outline-none transition-[border-color,box-shadow] duration-150 hover:border-border-strong " +
  "focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_var(--ring)]";

const chevron =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23575d83' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

/** Select de la barra de filtros de un listado: más bajo que el de los formularios (text-small, py-2). */
export function FilterSelect({ className = "", style, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      {...props}
      className={`${selectClass} ${className}`}
      style={{ backgroundImage: chevron, ...style }}
    />
  );
}
