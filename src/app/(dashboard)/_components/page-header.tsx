import type { DashboardPageContent } from "@/config/site";
import { Ayuda } from "@/components/ui/ayuda";

/**
 * Cabecera estándar de cada página del panel: título (H3, no H1 — ver
 * design-system/MASTER.md), descripción, y un slot opcional a la derecha para
 * la acción principal (ej. "Nuevo cliente").
 */
export function DashboardPageHeader({
  content,
  action,
}: {
  content: DashboardPageContent;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-h3 font-semibold text-foreground">
          {content.title}
          {content.ayuda && <Ayuda texto={content.ayuda} titulo={content.title} dataCy="pagina" />}
        </h1>
        <p className="mt-1.5 max-w-2xl text-body text-muted-foreground">{content.description}</p>
      </div>
      {action && <div className="shrink-0 pt-1">{action}</div>}
    </div>
  );
}
