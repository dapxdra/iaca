import Link from "next/link";
import { AlertTriangle, CornerDownRight, FileStack, ShieldCheck } from "lucide-react";
import { ayudaContent, dashboardPages } from "@/config/site";
import { Ayuda } from "@/components/ui/ayuda";
import { requireRole, isStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { parseDateRange } from "@/lib/date-range";
import {
  listTramites,
  listAlertas,
  listTramitePadreOptions,
  filtrarTramites,
  TRAMITE_FILTRO_ESTADO_GRUPOS,
  TRAMITE_FILTRO_TIPO_VISADOS,
  type Tramite,
  type TramitePadreOption,
} from "@/services/tramites.service";
import { listProyectoOptions, listSubproyectoOptions } from "@/services/proyectos.service";
import { DashboardPageHeader } from "../_components/page-header";
import { SearchField } from "../_components/search-field";
import { EstadoControl } from "../_components/estado-control";
import { TableWrap, Th, Td, MobileOnly } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { EstadoTramiteBadge } from "@/components/ui/badge";
import {
  TRAMITE_ESTADOS,
  TRAMITE_TIPOS,
  TRAMITE_TIPO_LABEL,
  agruparSubtramites,
  type TramiteTipo,
} from "@/lib/proyecto-flujo";
import { DeleteForm } from "@/components/ui/delete-form";
import { TramiteDialog } from "./tramite-dialog";
import { TramiteFilters } from "./tramite-filters";
import { cambiarEstadoTramiteAction, deleteTramiteAction } from "./actions";

export const dynamic = "force-dynamic";

const UMBRALES_FIJOS = [15, 30, 45];

/** Opción por defecto del panel: cada trámite contra el umbral de su estado. */
const POR_ESTADO = "estado";

type Params = {
  umbral?: string;
  desde?: string;
  hasta?: string;
  q?: string;
  estado?: string;
  tipo?: string;
  agrupar?: string;
};

type Fila = { tramite: Tramite; anidado: boolean; esperando: TramiteTipo[] };

/** Filas por proyecto, el código más nuevo primero (como el listado de Proyectos). */
function porProyecto(filas: Fila[]) {
  const grupos = new Map<string, { id: string; proyecto: Tramite["proyecto"]; filas: Fila[] }>();
  for (const f of filas) {
    const grupo = grupos.get(f.tramite.proyecto_id);
    if (grupo) grupo.filas.push(f);
    else grupos.set(f.tramite.proyecto_id, { id: f.tramite.proyecto_id, proyecto: f.tramite.proyecto, filas: [f] });
  }
  return [...grupos.values()].sort((a, b) =>
    (b.proyecto?.codigo ?? "").localeCompare(a.proyecto?.codigo ?? "")
  );
}

export default async function TramitesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, profile] = await Promise.all([searchParams, requireRole(["admin", "oficina"])]);
  const canWrite = isStaff(profile.role);
  // Por defecto, el umbral de cada estado: es el mismo que usan las
  // notificaciones, así el panel muestra exactamente lo que se está avisando.
  const umbralDias = UMBRALES_FIJOS.includes(Number(params.umbral)) ? Number(params.umbral) : undefined;
  const opciones = [
    { key: POR_ESTADO, label: "Por estado", activo: umbralDias === undefined },
    ...UMBRALES_FIJOS.map((u) => ({ key: String(u), label: `${u}`, activo: u === umbralDias })),
  ];

  // Lo que no sea un valor conocido se ignora (URL editada a mano).
  const filtros = {
    q: params.q?.trim().slice(0, 100) || undefined,
    estado:
      params.estado &&
      (params.estado in TRAMITE_FILTRO_ESTADO_GRUPOS ||
        (TRAMITE_ESTADOS as readonly string[]).includes(params.estado))
        ? params.estado
        : undefined,
    tipo:
      params.tipo &&
      (params.tipo === TRAMITE_FILTRO_TIPO_VISADOS ||
        (TRAMITE_TIPOS as readonly string[]).includes(params.tipo))
        ? params.tipo
        : undefined,
    fechaEnvio: parseDateRange(params),
  };
  const hasFilters = Boolean(
    filtros.q || filtros.estado || filtros.tipo || filtros.fechaEnvio.desde || filtros.fechaEnvio.hasta
  );
  const agrupado = params.agrupar === "proyecto";

  // Cambiar el umbral del panel no debe perder los filtros de la tabla.
  function umbralHref(key: string) {
    const { umbral: _umbral, ...resto } = params;
    const qs = new URLSearchParams(
      Object.entries(resto).filter((e): e is [string, string] => Boolean(e[1]))
    );
    if (key !== POR_ESTADO) qs.set("umbral", key);
    return qs.size > 0 ? `/tramites?${qs.toString()}` : "/tramites";
  }

  const [alertas, todos, proyectos, subproyectos, padres] = await Promise.all([
    listAlertas(umbralDias),
    listTramites(),
    canWrite ? listProyectoOptions() : Promise.resolve([]),
    canWrite ? listSubproyectoOptions() : Promise.resolve([]),
    canWrite ? listTramitePadreOptions() : Promise.resolve([]),
  ]);
  // Sobre la lista completa: "Esperando: …" y quién tiene sub-trámites no
  // dependen del filtro.
  const filas = agruparSubtramites(filtrarTramites(todos, filtros), todos);
  const conSubtramites = new Set(todos.map((t) => t.tramite_padre_id).filter(Boolean));
  const columnas = canWrite ? 5 : 4;

  const fila = (f: Fila) => (
    <FilaTramite
      key={f.tramite.id}
      fila={f}
      agrupado={agrupado}
      edicion={
        canWrite
          ? { proyectos, subproyectos, padres, tieneSubtramites: conSubtramites.has(f.tramite.id) }
          : null
      }
    />
  );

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
      {todos.length > 0 && (
        <div className="flex flex-wrap items-center gap-3" data-cy="tramites-filtros">
          <SearchField placeholder="Proyecto, entidad o expediente" dataCy="tramites-search" />
          <TramiteFilters />
        </div>
      )}

      {todos.length === 0 ? (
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
      ) : filas.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={FileStack}
            title="Sin coincidencias"
            description={
              hasFilters
                ? "Ningún trámite coincide con la búsqueda o los filtros."
                : "No hay trámites para mostrar."
            }
          />
        </div>
      ) : (
        <TableWrap data-cy="tramites-table">
          <thead>
            <tr>
              <Th>{agrupado ? "Subproyecto" : "Proyecto"}</Th>
              <Th hideOnMobile>Entidad y tipo</Th>
              <Th hideOnMobile>Envío y revisión</Th>
              <Th hideOnMobile>Estado</Th>
              {canWrite && (
                <Th className="w-0 text-right">
                  <span className="sr-only md:not-sr-only">Acciones</span>
                </Th>
              )}
            </tr>
          </thead>
          {agrupado ? (
            porProyecto(filas).map((g) => (
              <tbody key={g.id} data-cy={`tramites-grupo-${g.id}`}>
                <tr className="!bg-surface-sunken/50">
                  <th
                    colSpan={columnas}
                    scope="colgroup"
                    className="border-y border-border px-3 py-2 text-left font-normal md:px-4"
                  >
                    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      {g.proyecto ? (
                        <Link
                          href={`/proyectos/${g.proyecto.id}`}
                          className="font-semibold tabular-nums text-accent transition-colors hover:text-primary hover:underline"
                        >
                          {g.proyecto.codigo}
                        </Link>
                      ) : (
                        "—"
                      )}
                      {g.proyecto && <span className="text-foreground">{g.proyecto.nombre}</span>}
                      <span className="tabular-nums text-muted-foreground">
                        · {g.filas.length === 1 ? "1 trámite" : `${g.filas.length} trámites`}
                      </span>
                    </span>
                  </th>
                </tr>
                {g.filas.map(fila)}
              </tbody>
            ))
          ) : (
            <tbody>{filas.map(fila)}</tbody>
          )}
        </TableWrap>
      )}
    </div>
  );
}

/**
 * Una fila de la tabla. Agrupada por proyecto, la primera columna muestra
 * solo el subproyecto: el proyecto ya está en el encabezado del grupo.
 */
function FilaTramite({
  fila: { tramite: t, anidado, esperando },
  agrupado,
  edicion,
}: {
  fila: Fila;
  agrupado: boolean;
  /** null = solo lectura. */
  edicion: {
    proyectos: { id: string; codigo: string; nombre: string }[];
    subproyectos: { id: string; proyecto_id: string; nombre: string }[];
    padres: TramitePadreOption[];
    tieneSubtramites: boolean;
  } | null;
}) {
  // Va dos veces (celular y escritorio) porque en celular la columna Estado se oculta.
  const cambiarEstado = (dataCy: string) => (
    <EstadoControl
      action={cambiarEstadoTramiteAction}
      id={t.id}
      flujo="tramite"
      estadoActual={t.estado}
      tipo={t.tipo_tramite}
      pideFechaEnvio={!t.fecha_envio}
      compact
      dataCy={dataCy}
    />
  );

  return (
    <tr data-cy={`tramite-row-${t.id}`} className="group">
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
          {/* flex-1: ocupa toda la celda, así el cambio de estado (celular)
              mide lo mismo en todas las filas y no según el texto de cada una. */}
          <div className="min-w-0 flex-1">
            {anidado && <span className="sr-only">Sub-trámite: </span>}
            {agrupado ? (
              t.subproyecto ? (
                <span className="text-foreground">{t.subproyecto.nombre}</span>
              ) : (
                <span className="text-muted-foreground">Todo el proyecto</span>
              )
            ) : (
              <>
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
              </>
            )}
            {/* En celulares el estado va apilado: con él en su propia
                columna, las acciones de la fila no cabían. */}
            <MobileOnly>
              <span className="text-foreground">{t.entidad}</span> ·{" "}
              {TRAMITE_TIPO_LABEL[t.tipo_tramite]}
              {t.numero_expediente && (
                <span className="block tabular-nums">Exp. {t.numero_expediente}</span>
              )}
              {esperando.length > 0 && (
                <span className="block font-medium text-warning">
                  Esperando: {esperando.map((e) => TRAMITE_TIPO_LABEL[e]).join(", ")}
                </span>
              )}
              <span className="mt-1.5 block">
                <EstadoTramiteBadge estado={t.estado} />
              </span>
              {/* w-0 min-w-full: no aporta ancho mínimo a la columna (el select
                  fijo de 192 px la empujaba a scroll) y llena la celda; el
                  select, con max-w-full, se ajusta a eso. */}
              {edicion && (
                <span className="mt-2 block w-0 min-w-full">
                  {cambiarEstado(`tramite-estado-m-${t.id}`)}
                </span>
              )}
            </MobileOnly>
          </div>
        </div>
      </Td>
      {/* Tipo y expediente debajo de la entidad, y la revisión debajo del
          envío: con el cambio de estado en la fila, en columnas aparte la
          tabla no cabía sin scroll. */}
      <Td hideOnMobile className="text-foreground">
        {t.entidad}
        <span className="block text-small text-muted-foreground">
          {TRAMITE_TIPO_LABEL[t.tipo_tramite]}
        </span>
        {t.numero_expediente && (
          <span className="block text-small tabular-nums text-muted-foreground">
            Exp. {t.numero_expediente}
          </span>
        )}
        {esperando.length > 0 && (
          <span className="block text-small font-medium text-warning" data-cy={`tramite-esperando-${t.id}`}>
            Esperando: {esperando.map((e) => TRAMITE_TIPO_LABEL[e]).join(", ")}
          </span>
        )}
      </Td>
      <Td hideOnMobile className="whitespace-nowrap">
        {t.fecha_envio ? formatDate(t.fecha_envio) : <span className="text-muted-foreground">Sin enviar</span>}
        {t.fecha_ultima_revision && (
          <span className="block text-small text-muted-foreground">
            Rev. {formatDate(t.fecha_ultima_revision)}
          </span>
        )}
      </Td>
      <Td hideOnMobile>
        <div className="flex flex-col items-start gap-2">
          <EstadoTramiteBadge estado={t.estado} />
          {edicion && cambiarEstado(`tramite-estado-${t.id}`)}
        </div>
      </Td>
      {edicion && (
        <Td className="text-right">
          <div className="flex justify-end gap-2 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <TramiteDialog
              proyectos={edicion.proyectos}
              subproyectos={edicion.subproyectos}
              padres={edicion.padres}
              tramite={t}
              tieneSubtramites={edicion.tieneSubtramites}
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
  );
}
