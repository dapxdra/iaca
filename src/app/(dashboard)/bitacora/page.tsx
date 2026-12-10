import Link from "next/link";
import { z } from "zod";
import { ClipboardList, Download, Flag, ImageOff } from "lucide-react";
import { dashboardPages } from "@/config/site";
import { requireRole, isStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { parseDateRange } from "@/lib/date-range";
import { listBitacora, type BitacoraEntry } from "@/services/bitacora.service";
import { listProyectoOptions } from "@/services/proyectos.service";
import { listEventoOptions } from "@/services/eventos.service";
import { listProfileOptions } from "@/services/profiles.service";
import { DashboardPageHeader } from "../_components/page-header";
import { SearchField } from "../_components/search-field";
import { TableWrap, Th, Td, MobileOnly } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteForm } from "@/components/ui/delete-form";
import { BitacoraDialog } from "./bitacora-dialog";
import { BitacoraFilters } from "./bitacora-filters";
import { OutboxPanel } from "@/components/offline/outbox-panel";
import { OfflineSetup } from "@/components/offline/offline-setup";
import { InstallPrompt } from "@/components/offline/install-prompt";
import { deleteBitacoraAction } from "./actions";

export const dynamic = "force-dynamic";

const LIMITE = 150;

type Params = {
  q?: string;
  proyecto?: string;
  evento?: string;
  trabajador?: string;
  desde?: string;
  hasta?: string;
  agrupar?: string;
};

const guid = z.guid();
/** Un id de la URL que no sea un uuid se ignora (URL editada a mano). */
const idParam = (v: string | undefined) => (guid.safeParse(v).success ? v : undefined);

function horas(inicio: string | null, fin: string | null) {
  if (!inicio && !fin) return "—";
  return `${inicio?.slice(0, 5) ?? "··"} – ${fin?.slice(0, 5) ?? "··"}`;
}

/**
 * Entradas por proyecto. Los grupos quedan en el orden en que aparece su
 * entrada más reciente: arriba, el proyecto con actividad más nueva.
 */
function porProyecto(entradas: BitacoraEntry[]) {
  const grupos = new Map<
    string,
    { id: string; proyecto: BitacoraEntry["proyecto"]; entradas: BitacoraEntry[] }
  >();
  for (const b of entradas) {
    const id = b.proyecto?.id ?? "";
    const grupo = grupos.get(id);
    if (grupo) grupo.entradas.push(b);
    else grupos.set(id, { id, proyecto: b.proyecto, entradas: [b] });
  }
  return [...grupos.values()];
}

export default async function BitacoraPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, profile] = await Promise.all([
    searchParams,
    requireRole(["admin", "oficina", "campo"]),
  ]);
  const staff = isStaff(profile.role);
  const filtros = {
    search: params.q?.trim().slice(0, 100) || undefined,
    proyectoId: idParam(params.proyecto),
    // Sin proyecto el selector de evento no se muestra; no se filtra a ciegas.
    eventoId: params.proyecto ? idParam(params.evento) : undefined,
    trabajadorId: idParam(params.trabajador),
    fecha: parseDateRange(params),
  };
  const hasFilters = Boolean(
    filtros.search ||
      filtros.proyectoId ||
      filtros.eventoId ||
      filtros.trabajadorId ||
      filtros.fecha.desde ||
      filtros.fecha.hasta
  );
  const agrupado = params.agrupar === "proyecto";

  const [entradas, proyectos, eventos, trabajadores] = await Promise.all([
    listBitacora({ ...filtros, limit: LIMITE }),
    listProyectoOptions(),
    listEventoOptions(),
    // RLS no deja a campo leer otros perfiles: su único filtro posible es "las mías".
    staff
      ? listProfileOptions(["admin", "oficina", "campo"])
      : Promise.resolve([{ id: profile.userId, full_name: "Mis entradas" }]),
  ]);

  const fila = (b: BitacoraEntry) => (
    <FilaBitacora key={b.id} entrada={b} agrupado={agrupado} enlazarProyecto={staff} />
  );

  return (
    <div data-cy="page-bitacora" className="flex animate-fade-in flex-col gap-6">
      <DashboardPageHeader
        content={dashboardPages.bitacora}
        action={
          proyectos.length > 0 ? <BitacoraDialog proyectos={proyectos} eventos={eventos} /> : null
        }
      />

      <InstallPrompt />
      <OutboxPanel />
      <OfflineSetup proyectos={proyectos} eventos={eventos} />

      {proyectos.length > 0 && (entradas.length > 0 || hasFilters) && (
        <div className="flex flex-wrap items-center gap-3" data-cy="bitacora-filtros">
          <SearchField placeholder="Actividad u observaciones" dataCy="bitacora-search" />
          <BitacoraFilters proyectos={proyectos} eventos={eventos} trabajadores={trabajadores} />
        </div>
      )}

      {proyectos.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={ClipboardList}
            title="No hay proyectos activos"
            description="Pedí a la oficina que cree un proyecto para poder registrar bitácora."
            action={
              staff ? (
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
            description="Ninguna entrada coincide con la búsqueda o los filtros."
          />
        </div>
      ) : entradas.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-raised shadow-sm">
          <EmptyState
            icon={ClipboardList}
            title="Todavía no hay entradas"
            description="Registrá la primera actividad de campo."
            action={<BitacoraDialog proyectos={proyectos} eventos={eventos} />}
          />
        </div>
      ) : (
        <>
          <TableWrap data-cy="bitacora-table">
            <thead>
              <tr>
                <Th>Fecha</Th>
                {!agrupado && <Th hideOnMobile>Proyecto</Th>}
                <Th>Actividad</Th>
                <Th hideOnMobile>Horario</Th>
                <Th hideOnMobile>Trabajador</Th>
                <Th hideOnMobile>Equipo</Th>
                <Th hideOnMobile>Fotos</Th>
                <Th className="w-0" />
              </tr>
            </thead>
            {agrupado ? (
              porProyecto(entradas).map((g) => (
                <tbody key={g.id} data-cy={`bitacora-grupo-${g.id}`}>
                  <tr className="!bg-surface-sunken/50">
                    <th
                      colSpan={7}
                      scope="colgroup"
                      className="border-y border-border px-3 py-2 text-left font-normal md:px-4"
                    >
                      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        {!g.proyecto ? (
                          "—"
                        ) : staff ? (
                          <Link
                            href={`/proyectos/${g.proyecto.id}`}
                            className="font-semibold tabular-nums text-accent transition-colors hover:text-primary hover:underline"
                          >
                            {g.proyecto.codigo}
                          </Link>
                        ) : (
                          <span className="font-semibold tabular-nums text-foreground">
                            {g.proyecto.codigo}
                          </span>
                        )}
                        {g.proyecto && <span className="text-foreground">{g.proyecto.nombre}</span>}
                        <span className="tabular-nums text-muted-foreground">
                          · {g.entradas.length === 1 ? "1 entrada" : `${g.entradas.length} entradas`}
                        </span>
                      </span>
                    </th>
                  </tr>
                  {g.entradas.map(fila)}
                </tbody>
              ))
            ) : (
              <tbody>{entradas.map(fila)}</tbody>
            )}
          </TableWrap>
          {entradas.length === LIMITE && (
            <p className="text-small text-muted-foreground" data-cy="bitacora-limite">
              Se muestran las {LIMITE} entradas más recientes. Usá los filtros para ver las
              anteriores.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Una entrada. Agrupada por proyecto no lleva la columna Proyecto: ya está
 * en el encabezado del grupo.
 */
function FilaBitacora({
  entrada: b,
  agrupado,
  enlazarProyecto,
}: {
  entrada: BitacoraEntry;
  agrupado: boolean;
  /** Campo no tiene acceso al detalle del proyecto: ve el código sin enlace. */
  enlazarProyecto: boolean;
}) {
  return (
    <tr data-cy={`bitacora-row-${b.id}`} className="group">
      <Td className="whitespace-nowrap text-muted-foreground">
        {formatDate(b.fecha)}
        {b.proyecto && !agrupado && (
          <MobileOnly>
            <span className="whitespace-nowrap tabular-nums text-foreground">
              {b.proyecto.codigo}
            </span>
          </MobileOnly>
        )}
      </Td>
      {!agrupado && (
        <Td hideOnMobile className="whitespace-nowrap">
          {!b.proyecto ? (
            "—"
          ) : enlazarProyecto ? (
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
      )}
      <Td className="max-w-md text-foreground">
        {b.actividad}
        {b.evento && (
          <span
            className="mt-1 flex items-start gap-1.5 text-small text-muted-foreground"
            data-cy={`bitacora-evento-${b.id}`}
            title={b.evento.descripcion}
          >
            <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2">
              <span className="sr-only">Evento: </span>
              {formatDate(b.evento.fecha)} · {b.evento.descripcion}
            </span>
          </span>
        )}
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
              <span className="text-small text-muted-foreground">+{b.fotos.length - 3}</span>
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
  );
}
