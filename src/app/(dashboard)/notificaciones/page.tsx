import Link from "next/link";
import { BellOff, FileStack, FolderKanban, Layers } from "lucide-react";
import { alertasContent, dashboardPages, ayudaContent } from "@/config/site";
import { Ayuda } from "@/components/ui/ayuda";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  getAlertasConfig,
  getDuracionesEstado,
  getUmbralesTramite,
  listNotificaciones,
} from "@/services/notificaciones.service";
import { DashboardPageHeader } from "../_components/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Section } from "@/components/ui/section";
import { ActionButton, AlertasConfigForm } from "./notificaciones-forms";
import {
  ejecutarRevisionAction,
  marcarLeidaAction,
  marcarTodasLeidasAction,
} from "./actions";

export const dynamic = "force-dynamic";

const FILTROS = [
  { key: "no-leidas", label: "No leídas" },
  { key: "todas", label: "Todas" },
] as const;

const ICONO_TIPO = {
  proyecto_sin_movimiento: FolderKanban,
  tramite_sin_movimiento: FileStack,
  subproyecto_demorado: Layers,
} as const;

export default async function NotificacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string }>;
}) {
  const [{ ver }, profile] = await Promise.all([
    searchParams,
    requireRole(["admin", "oficina"]),
  ]);
  const soloNoLeidas = ver !== "todas";
  const esAdmin = profile.role === "admin";

  const [notificaciones, config, umbrales, duraciones] = await Promise.all([
    listNotificaciones(soloNoLeidas),
    esAdmin ? getAlertasConfig() : Promise.resolve(null),
    esAdmin ? getUmbralesTramite() : Promise.resolve(null),
    esAdmin ? getDuracionesEstado() : Promise.resolve(null),
  ]);
  const hayNoLeidas = notificaciones.some((n) => !n.leida_at);

  return (
    <div data-cy="page-notificaciones" className="flex animate-fade-in flex-col gap-6">
      <DashboardPageHeader
        content={dashboardPages.notificaciones}
        action={
          hayNoLeidas ? (
            <ActionButton
              action={marcarTodasLeidasAction}
              label={alertasContent.marcarTodasLabel}
              toastTitle="Listo"
              dataCy="notificaciones-marcar-todas"
            />
          ) : null
        }
      />

      <section
        data-cy="notificaciones-lista"
        className="animate-rise overflow-hidden rounded-lg border border-border bg-surface-raised shadow-sm"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-sunken px-5 py-3">
          <h2 className="flex items-center gap-2 text-body font-semibold text-foreground">
            <span>
              {soloNoLeidas ? "No leídas" : "Todas"}
              <span className="ml-1.5 tabular-nums text-muted-foreground">
                ({notificaciones.length})
              </span>
            </span>
            <Ayuda
              texto={ayudaContent.notificaciones.bandeja}
              titulo="Bandeja de avisos"
              dataCy="notificaciones-lista"
            />
          </h2>
          <div
            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface-raised p-0.5"
            role="group"
            aria-label="Filtrar notificaciones"
          >
            {FILTROS.map((f) => {
              const activo = (f.key === "todas") === !soloNoLeidas;
              return (
                <Link
                  key={f.key}
                  href={f.key === "todas" ? "/notificaciones?ver=todas" : "/notificaciones"}
                  data-cy={`notificaciones-filtro-${f.key}`}
                  aria-current={activo ? "true" : undefined}
                  className={`rounded-[4px] px-2.5 py-1 text-small font-medium transition-colors ${
                    activo
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </Link>
              );
            })}
          </div>
        </header>

        {notificaciones.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title={alertasContent.vacioTitulo}
            description={soloNoLeidas ? alertasContent.vacioNoLeidas : alertasContent.vacioTodas}
            dataCy="notificaciones-vacio"
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {notificaciones.map((n) => {
              const Icon = ICONO_TIPO[n.tipo];
              const leida = Boolean(n.leida_at);
              return (
                <li
                  key={n.id}
                  data-cy={`notificacion-${n.id}`}
                  className={`flex items-start gap-4 px-5 py-4 ${leida ? "" : "bg-accent/5"}`}
                >
                  <span
                    className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${
                      leida
                        ? "border-border text-muted-foreground"
                        : "border-warning/40 bg-warning/12 text-warning"
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {/* Texto y acciones en su propio contenedor: si las acciones
                      bajan de línea, quedan alineadas con el texto y no con el icono. */}
                  <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-4 gap-y-2">
                    <div className="min-w-0 flex-1 basis-60">
                      <p
                        className={`text-body ${
                          leida ? "text-muted-foreground" : "font-semibold text-foreground"
                        }`}
                      >
                        {!leida && <span className="sr-only">No leída: </span>}
                        {n.titulo}
                      </p>
                      <p className="mt-0.5 text-small text-muted-foreground">{n.mensaje}</p>
                      <p className="mt-1 text-small text-muted-foreground">
                        {formatDate(n.created_at)}
                      </p>
                    </div>
                    {/* -ml-2: el texto de "Ver" (botón con px-2) alinea con el de arriba. */}
                    <div className="-ml-2 flex shrink-0 items-center gap-2">
                      <Link
                        href={n.enlace}
                        data-cy={`notificacion-ver-${n.id}`}
                        className="rounded-md px-2 py-1 text-small font-semibold text-accent transition-colors hover:text-primary hover:underline"
                      >
                        Ver
                      </Link>
                      {!leida && (
                        <ActionButton
                          action={marcarLeidaAction}
                          id={n.id}
                          label={alertasContent.marcarLeidaLabel}
                          toastTitle="Listo"
                          variant="ghost"
                          dataCy={`notificacion-leida-${n.id}`}
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {config && (
        <Section
          title={alertasContent.configTitulo}
          ayuda={ayudaContent.notificaciones.config} dataCy="alertas-config"
          action={
            <ActionButton
              action={ejecutarRevisionAction}
              label={alertasContent.ejecutarLabel}
              toastTitle="Revisión completada"
              dataCy="alertas-ejecutar"
            />
          }
        >
          <p className="mb-4 text-small text-muted-foreground">
            {alertasContent.configDescripcion}
          </p>
          {umbrales && duraciones && (
            <AlertasConfigForm config={config} umbrales={umbrales} duraciones={duraciones} />
          )}
        </Section>
      )}
    </div>
  );
}
