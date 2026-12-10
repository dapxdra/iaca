import Link from "next/link";
import { ClipboardList, Download, ImageOff } from "lucide-react";
import { dashboardPages } from "@/config/site";
import { requireRole, isStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { parseDateRange } from "@/lib/date-range";
import { listBitacora } from "@/services/bitacora.service";
import { listProyectoOptions } from "@/services/proyectos.service";
import { DashboardPageHeader } from "../_components/page-header";
import { DateRangeFilter } from "../_components/date-range-filter";
import { TableWrap, Th, Td, MobileOnly } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteForm } from "@/components/ui/delete-form";
import { BitacoraDialog } from "./bitacora-dialog";
import { OutboxPanel } from "@/components/offline/outbox-panel";
import { OfflineSetup } from "@/components/offline/offline-setup";
import { InstallPrompt } from "@/components/offline/install-prompt";
import { deleteBitacoraAction } from "./actions";

export const dynamic = "force-dynamic";

function horas(inicio: string | null, fin: string | null) {
  if (!inicio && !fin) return "—";
  return `${inicio?.slice(0, 5) ?? "··"} – ${fin?.slice(0, 5) ?? "··"}`;
}

export default async function BitacoraPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; hasta?: string }>;
}) {
  const [params, profile] = await Promise.all([
    searchParams,
    requireRole(["admin", "oficina", "campo"]),
  ]);
  const fecha = parseDateRange(params);
  const hasFilters = Boolean(fecha.desde || fecha.hasta);
  const [entradas, proyectos] = await Promise.all([
    listBitacora({ limit: 150, fecha }),
    listProyectoOptions(),
  ]);

  return (
    <div data-cy="page-bitacora" className="flex animate-fade-in flex-col gap-6">
      <DashboardPageHeader
        content={dashboardPages.bitacora}
        action={proyectos.length > 0 ? <BitacoraDialog proyectos={proyectos} /> : null}
      />

      <InstallPrompt />
      <OutboxPanel />
      <OfflineSetup proyectos={proyectos} />

      {proyectos.length > 0 && (entradas.length > 0 || hasFilters) && (
        <DateRangeFilter dataCy="bitacora" />
      )}

      {proyectos.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={ClipboardList}
            title="No hay proyectos activos"
            description="Pedí a la oficina que cree un proyecto para poder registrar bitácora."
            action={
              isStaff(profile.role) ? (
                <Link
                  href="/proyectos"
                  className="text-small font-medium text-accent hover:underline"
                >
                  Ir a Proyectos
                </Link>
              ) : null
            }
          />
        </div>
      ) : entradas.length === 0 && hasFilters ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={ClipboardList}
            title="Sin coincidencias"
            description="No hay entradas en ese rango de fechas."
          />
        </div>
      ) : entradas.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={ClipboardList}
            title="Todavía no hay entradas"
            description="Registrá la primera actividad de campo."
            action={<BitacoraDialog proyectos={proyectos} />}
          />
        </div>
      ) : (
        <TableWrap data-cy="bitacora-table">
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th hideOnMobile>Proyecto</Th>
              <Th>Actividad</Th>
              <Th hideOnMobile>Horario</Th>
              <Th hideOnMobile>Trabajador</Th>
              <Th hideOnMobile>Equipo</Th>
              <Th hideOnMobile>Fotos</Th>
              <Th className="w-0" />
            </tr>
          </thead>
          <tbody>
            {entradas.map((b) => (
              <tr key={b.id} data-cy={`bitacora-row-${b.id}`} className="group">
                <Td className="whitespace-nowrap text-muted-foreground">
                  {formatDate(b.fecha)}
                  {b.proyecto && (
                    <MobileOnly>
                      <span className="whitespace-nowrap tabular-nums text-foreground">
                        {b.proyecto.codigo}
                      </span>
                    </MobileOnly>
                  )}
                </Td>
                <Td hideOnMobile className="whitespace-nowrap">
                  {!b.proyecto ? (
                    "—"
                  ) : isStaff(profile.role) ? (
                    <Link
                      href={`/proyectos/${b.proyecto.id}`}
                      className="tabular-nums text-accent transition-colors hover:text-primary hover:underline"
                    >
                      {b.proyecto.codigo}
                    </Link>
                  ) : (
                    <span className="tabular-nums text-foreground">{b.proyecto.codigo}</span>
                  )}
                </Td>
                <Td className="max-w-md text-foreground">
                  {b.actividad}
                  {b.archivos.length > 0 && (
                    <ul className="mt-1.5 flex flex-col gap-1" data-cy={`bitacora-archivos-${b.id}`}>
                      {b.archivos.map((a) =>
                        a.url ? (
                          <li key={a.id}>
                            {/* Ancho máximo fijo: en una celda de tabla `truncate`
                                no corta (la columna crece con el nombre). */}
                            <a
                              href={a.url}
                              download={a.nombre}
                              title={a.nombre}
                              data-cy={`bitacora-archivo-descargar-${a.id}`}
                              className="inline-flex max-w-32 items-center gap-1 text-small font-medium text-accent hover:underline md:max-w-xs"
                            >
                              <Download className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{a.nombre}</span>
                            </a>
                          </li>
                        ) : null
                      )}
                    </ul>
                  )}
                </Td>
                <Td hideOnMobile className="whitespace-nowrap tabular-nums text-muted-foreground">
                  {horas(b.hora_inicio, b.hora_fin)}
                </Td>
                <Td hideOnMobile className="text-muted-foreground">
                  {b.trabajador?.full_name ?? "—"}
                </Td>
                <Td hideOnMobile className="text-muted-foreground">{b.equipo_utilizado ?? "—"}</Td>
                <Td hideOnMobile>
                  {b.fotos.length === 0 ? (
                    <span className="text-muted-foreground">
                      <ImageOff className="h-4 w-4" />
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {b.fotos.slice(0, 3).map((f) =>
                        f.url ? (
                          // Miniatura de una URL firmada (privada, expira) — <img>
                          // simple, no next/image (dominio y query cambian por request).
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={f.id}
                            src={f.url}
                            alt={f.descripcion ?? "Foto de bitácora"}
                            className="h-8 w-8 rounded-md border border-border object-cover"
                          />
                        ) : null
                      )}
                      {b.fotos.length > 3 && (
                        <span className="text-small text-muted-foreground">
                          +{b.fotos.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </Td>
                <Td className="text-right">
                  <span className="opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <DeleteForm
                      action={deleteBitacoraAction}
                      id={b.id}
                      entityLabel="esta entrada"
                      dataCy={`bitacora-delete-${b.id}`}
                    />
                  </span>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  );
}
