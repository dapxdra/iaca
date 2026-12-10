import Link from "next/link";
import { AlertTriangle, CornerDownRight, FileStack, ShieldCheck } from "lucide-react";
import { ayudaContent, dashboardPages } from "@/config/site";
import { Ayuda } from "@/components/ui/ayuda";
import { requireRole, isStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { parseDateRange } from "@/lib/date-range";
import { listTramites, listAlertas, listTramitePadreOptions } from "@/services/tramites.service";
import { listProyectoOptions, listSubproyectoOptions } from "@/services/proyectos.service";
import { DashboardPageHeader } from "../_components/page-header";
import { DateRangeFilter } from "../_components/date-range-filter";
import { TableWrap, Th, Td, MobileOnly } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { EstadoTramiteBadge } from "@/components/ui/badge";
import { TRAMITE_TIPO_LABEL, agruparSubtramites } from "@/lib/proyecto-flujo";
import { DeleteForm } from "@/components/ui/delete-form";
import { TramiteDialog } from "./tramite-dialog";
import { deleteTramiteAction } from "./actions";

export const dynamic = "force-dynamic";

const UMBRALES_FIJOS = [15, 30, 45];

/** Opción por defecto del panel: cada trámite contra el umbral de su estado. */
const POR_ESTADO = "estado";

export default async function TramitesPage({
  searchParams,
}: {
  searchParams: Promise<{ umbral?: string; desde?: string; hasta?: string }>;
}) {
  const [{ umbral, ...fechas }, profile] = await Promise.all([
    searchParams,
    requireRole(["admin", "oficina"]),
  ]);
  const canWrite = isStaff(profile.role);
  // Por defecto, el umbral de cada estado: es el mismo que usan las
  // notificaciones, así el panel muestra exactamente lo que se está avisando.
  const umbralDias = UMBRALES_FIJOS.includes(Number(umbral)) ? Number(umbral) : undefined;
  const opciones = [
    { key: POR_ESTADO, label: "Por estado", activo: umbralDias === undefined },
    ...UMBRALES_FIJOS.map((u) => ({ key: String(u), label: `${u}`, activo: u === umbralDias })),
  ];
  const fechaEnvio = parseDateRange(fechas);
  const hasFilters = Boolean(fechaEnvio.desde || fechaEnvio.hasta);

  // Cambiar el umbral del panel no debe perder el rango de fechas de la tabla.
  function umbralHref(key: string) {
    const qs = new URLSearchParams();
    if (key !== POR_ESTADO) qs.set("umbral", key);
    if (fechaEnvio.desde) qs.set("desde", fechaEnvio.desde);
    if (fechaEnvio.hasta) qs.set("hasta", fechaEnvio.hasta);
    return qs.size > 0 ? `/tramites?${qs.toString()}` : "/tramites";
  }

  const [alertas, tramites, proyectos, subproyectos, padres] = await Promise.all([
    listAlertas(umbralDias),
    listTramites(undefined, fechaEnvio),
    canWrite ? listProyectoOptions() : Promise.resolve([]),
    canWrite ? listSubproyectoOptions() : Promise.resolve([]),
    canWrite ? listTramitePadreOptions() : Promise.resolve([]),
  ]);
  const conSubtramites = new Set(tramites.map((t) => t.tramite_padre_id).filter(Boolean));

  return (
    <div data-cy="page-tramites" className="flex animate-fade-in flex-col gap-6">
      <DashboardPageHeader
        content={dashboardPages.tramites}
        action={
          canWrite && proyectos.length > 0 ? (
            <TramiteDialog proyectos={proyectos} subproyectos={subproyectos} padres={padres} />
          ) : null
        }
      />

      {/* Panel de alertas */}
      <section
        data-cy="tramites-alertas"
        className="animate-rise overflow-hidden rounded-lg border border-border bg-surface-raised shadow-sm"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-sunken px-5 py-3">
          <div className="flex items-center gap-2">
            {alertas.length > 0 ? (
              <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            )}
            <h2 className="text-body font-semibold text-foreground">
              {umbralDias === undefined
                ? "Superan el umbral de su estado"
                : `Sin movimiento hace ${umbralDias}+ días`}
              <span className="ml-1.5 tabular-nums text-muted-foreground">({alertas.length})</span>
            </h2>
            <Ayuda texto={ayudaContent.tramites.alertas} titulo="Trámites demorados" dataCy="tramites-alertas" />
          </div>
          <div
            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface-raised p-0.5"
            role="group"
            aria-label="Umbral de días"
          >
            {opciones.map((o) => (
              <Link
                key={o.key}
                href={umbralHref(o.key)}
                data-cy={`tramites-umbral-${o.key}`}
                aria-current={o.activo ? "true" : undefined}
                className={`rounded-[4px] px-2.5 py-1 text-small font-medium tabular-nums transition-colors ${
                  o.activo
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {o.label}
              </Link>
            ))}
          </div>
        </header>
        <div className="p-5">
          {alertas.length === 0 ? (
            <p className="flex items-center gap-2 text-small text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
              Ningún trámite abierto supera el umbral.
            </p>
          ) : (
            <ul className="-my-2.5 flex flex-col divide-y divide-border">
              {alertas.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2.5"
                >
                  <div className="min-w-0">
                    <span className="font-medium tabular-nums text-foreground">
                      {a.proyecto_codigo}
                    </span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {a.entidad} · {TRAMITE_TIPO_LABEL[a.tipo_tramite]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-small text-muted-foreground">
                      {/* Los pendientes también entran al panel y aún no tienen envío. */}
                      {a.fecha_envio ? `envío ${formatDate(a.fecha_envio)}` : "sin enviar"}
                    </span>
                    <span
                      title={a.umbral_dias ? `Umbral del estado: ${a.umbral_dias} días` : undefined}
                      className="rounded-full border border-warning/40 bg-warning/12 px-2 py-0.5 text-small font-semibold tabular-nums text-warning"
                    >
                      {a.dias_sin_revision}
                      {a.umbral_dias ? ` / ${a.umbral_dias}` : ""} días
                    </span>
                    <EstadoTramiteBadge estado={a.estado} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Tabla completa */}
      {(tramites.length > 0 || hasFilters) && (
        <DateRangeFilter dataCy="tramites" label="fecha de envío" />
      )}

      {tramites.length === 0 && hasFilters ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={FileStack}
            title="Sin coincidencias"
            description="No hay trámites enviados en ese rango de fechas."
          />
        </div>
      ) : tramites.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={FileStack}
            title="Todavía no hay trámites"
            description="Registrá el primer envío a una entidad para darle seguimiento."
            action={
              canWrite && proyectos.length > 0 ? (
                <TramiteDialog proyectos={proyectos} subproyectos={subproyectos} padres={padres} />
              ) : null
            }
          />
        </div>
      ) : (
        <TableWrap data-cy="tramites-table">
          <thead>
            <tr>
              <Th>Proyecto</Th>
              <Th hideOnMobile>Entidad y tipo</Th>
              <Th hideOnMobile>Expediente</Th>
              <Th hideOnMobile>Envío</Th>
              <Th hideOnMobile>Últ. revisión</Th>
              <Th hideOnMobile>Estado</Th>
              {canWrite && (
                <Th className="w-0 text-right">
                  <span className="sr-only md:not-sr-only">Acciones</span>
                </Th>
              )}
            </tr>
          </thead>
          <tbody>
            {agruparSubtramites(tramites).map(({ tramite: t, anidado, esperando }) => (
              <tr key={t.id} data-cy={`tramite-row-${t.id}`} className="group">
                <Td className="whitespace-nowrap">
                  {/* La sangría va en un contenedor y no en la celda: un `pl-*`
                      en la celda pierde contra su `md:px-4`. */}
                  <div className={`flex items-start gap-1.5 ${anidado ? "pl-5" : ""}`}>
                    {anidado && (
                      <CornerDownRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      {anidado && <span className="sr-only">Sub-trámite: </span>}
                      {t.proyecto ? (
                        <Link
                          href={`/proyectos/${t.proyecto.id}`}
                          className="tabular-nums text-accent transition-colors hover:text-primary hover:underline"
                        >
                          {t.proyecto.codigo}
                        </Link>
                      ) : (
                        "—"
                      )}
                      {t.subproyecto && (
                        <span className="block text-small text-muted-foreground">
                          {t.subproyecto.nombre}
                        </span>
                      )}
                      {/* En celulares el estado va apilado: con él en su propia
                          columna, las acciones de la fila no cabían. */}
                      <MobileOnly>
                        <span className="text-foreground">{t.entidad}</span> ·{" "}
                        {TRAMITE_TIPO_LABEL[t.tipo_tramite]}
                        {esperando.length > 0 && (
                          <span className="block font-medium text-warning">
                            Esperando: {esperando.map((e) => TRAMITE_TIPO_LABEL[e]).join(", ")}
                          </span>
                        )}
                        <span className="mt-1.5 block">
                          <EstadoTramiteBadge estado={t.estado} />
                        </span>
                      </MobileOnly>
                    </div>
                  </div>
                </Td>
                {/* Tipo debajo de la entidad (como en el panel de alertas): en una
                    columna aparte, la tabla no cabía en 1440 px sin scroll. */}
                <Td hideOnMobile className="text-foreground">
                  {t.entidad}
                  <span className="block text-small text-muted-foreground">
                    {TRAMITE_TIPO_LABEL[t.tipo_tramite]}
                  </span>
                  {esperando.length > 0 && (
                    <span
                      className="block text-small font-medium text-warning"
                      data-cy={`tramite-esperando-${t.id}`}
                    >
                      Esperando: {esperando.map((e) => TRAMITE_TIPO_LABEL[e]).join(", ")}
                    </span>
                  )}
                </Td>
                <Td hideOnMobile className="whitespace-nowrap tabular-nums">
                  {t.numero_expediente ?? "—"}
                </Td>
                <Td hideOnMobile className="whitespace-nowrap text-muted-foreground">
                  {formatDate(t.fecha_envio)}
                </Td>
                <Td hideOnMobile className="whitespace-nowrap text-muted-foreground">
                  {formatDate(t.fecha_ultima_revision)}
                </Td>
                <Td hideOnMobile>
                  <EstadoTramiteBadge estado={t.estado} />
                </Td>
                {canWrite && (
                  <Td className="text-right">
                    <div className="flex justify-end gap-2 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <TramiteDialog
                        proyectos={proyectos}
                        subproyectos={subproyectos}
                        padres={padres}
                        tramite={t}
                        tieneSubtramites={conSubtramites.has(t.id)}
                      />
                      <DeleteForm
                        action={deleteTramiteAction}
                        id={t.id}
                        entityLabel="este trámite"
                        dataCy={`tramite-delete-${t.id}`}
                      />
                    </div>
                  </Td>
                )}
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}
