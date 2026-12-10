import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, CornerDownRight, Download, FileText } from "lucide-react";
import { requireRole, isStaff } from "@/lib/auth";
import { formatColones, formatDate } from "@/lib/format";
import {
  getProyecto,
  listSubproyectos,
  ESTADO_FLOW,
} from "@/services/proyectos.service";
import { listClienteOptions } from "@/services/clientes.service";
import { listProfileOptions } from "@/services/profiles.service";
import { listBitacora } from "@/services/bitacora.service";
import { listTramites } from "@/services/tramites.service";
import { listEventos } from "@/services/eventos.service";
import {
  SUBPROYECTO_ESTADOS_TERMINADOS,
  SUBPROYECTO_ESTADO_SECUNDARIO_LABEL,
  TRAMITE_TIPO_LABEL,
  agruparSubtramites,
  esTramiteEnCurso,
  motivoBloqueo,
} from "@/lib/proyecto-flujo";
import { getCobroProyecto } from "@/services/cobros.service";
import { listArchivosProyecto } from "@/services/archivos.service";
import { Section, DataItem } from "@/components/ui/section";
import { Ayuda } from "@/components/ui/ayuda";
import { TableWrap, Th, Td, MobileOnly } from "@/components/ui/table";
import {
  EstadoProyectoBadge,
  EstadoSubproyectoBadge,
  EstadoTramiteBadge,
} from "@/components/ui/badge";
import { ProyectoEtapas } from "@/components/proyecto-etapas";
import { DeleteForm } from "@/components/ui/delete-form";
import { ProyectoDialog } from "../proyecto-dialog";
import { EstadoControl } from "../../_components/estado-control";
import { EnteroControl } from "./entero-control";
import { EstadosSecundariosControl } from "./estados-secundarios-control";
import { EditarSubproyectoDialog, SubproyectoDialog } from "./subproyecto-dialog";
import { AgregarTramitesDialog } from "./agregar-tramites-dialog";
import { EventoDialog } from "./evento-dialog";
import {
  cambiarEstadoAction,
  cambiarEstadoSubproyectoAction,
  deleteSubproyectoAction,
  deleteEventoAction,
} from "../actions";
import { cambiarEstadoTramiteAction } from "../../tramites/actions";
import { ayudaContent } from "@/config/site";

export const dynamic = "force-dynamic";

export default async function ProyectoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, profile] = await Promise.all([params, requireRole(["admin", "oficina"])]);
  const proyecto = await getProyecto(id);
  if (!proyecto) notFound();

  const canWrite = isStaff(profile.role);
  const [
    subproyectos,
    eventos,
    bitacora,
    tramites,
    cobro,
    archivos,
    clientes,
    responsables,
  ] = await Promise.all([
      listSubproyectos(id),
      listEventos(id),
      listBitacora({ proyectoId: id, limit: 8 }),
      listTramites(id),
      getCobroProyecto(id),
      listArchivosProyecto(id),
      canWrite ? listClienteOptions() : Promise.resolve([]),
      canWrite ? listProfileOptions(["admin", "oficina", "campo"]) : Promise.resolve([]),
    ]);

  const estadoIdx = ESTADO_FLOW.indexOf(proyecto.estado);
  const cancelado = proyecto.estado === "cancelado";
  const cerrado = proyecto.estado === "cerrado";
  // El entero del banco se paga durante Dibujo, antes de presentar el trámite;
  // desde ahí queda a la vista hasta el cierre.
  const muestraEntero =
    !cancelado && (cerrado || estadoIdx >= ESTADO_FLOW.indexOf("dibujo"));

  const tramitesEnCurso = tramites.filter((t) => esTramiteEnCurso(t.estado));
  const pendientesProyecto = {
    tramitesEnCurso: tramitesEnCurso.length,
    subproyectosAbiertos: subproyectos.filter(
      (s) => !SUBPROYECTO_ESTADOS_TERMINADOS.includes(s.estado)
    ).length,
  };
  // Trámite espera a que terminen los subproyectos y trámites para pasar a Entrega.
  const bloqueosProyecto = {
    cerrado: motivoBloqueo(pendientesProyecto),
    entrega:
      proyecto.estado === "tramite"
        ? motivoBloqueo({ ...pendientesProyecto, accion: "pasar a Entrega" })
        : null,
  };
  const bloqueoCierreSub = (subproyectoId: string) =>
    motivoBloqueo({
      accion: "pasar a Público e Inscrito",
      tramitesEnCurso: tramitesEnCurso.filter((t) => t.subproyecto_id === subproyectoId).length,
    });

  return (
    <div data-cy="page-proyecto-detalle" className="flex animate-fade-in flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/proyectos"
            className="inline-flex items-center gap-1.5 text-small text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Proyectos
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-h3 font-semibold tabular-nums text-foreground">
              {proyecto.codigo}
            </h1>
            <EstadoProyectoBadge estado={proyecto.estado} />
          </div>
          <p className="mt-1 text-body text-muted-foreground">{proyecto.nombre}</p>
        </div>
        {canWrite && (
          <ProyectoDialog
            clientes={clientes}
            responsables={responsables}
            proyecto={proyecto}
          />
        )}
      </div>

      {/* Flujo de estados */}
      <Section title="Flujo de trabajo" ayuda={ayudaContent.proyecto.flujo} dataCy="proyecto-flujo">
        <ProyectoEtapas estado={proyecto.estado} dataCy="proyecto-etapas" />

        {cancelado && (
          <p className="mt-4 rounded-md border border-danger/30 bg-danger/8 px-3 py-2 text-small font-medium text-danger">
            Proyecto cancelado.
          </p>
        )}

        {muestraEntero && (
          <div className="mt-4">
            <EnteroControl
              id={proyecto.id}
              pagado={proyecto.entero_pagado}
              pagadoAt={proyecto.entero_pagado_at}
              pagadoPor={proyecto.entero_pagado_por?.full_name ?? null}
              editable={canWrite && !cerrado}
            />
          </div>
        )}

        {canWrite && (
          <div className="mt-4 border-t border-border pt-4">
            <EstadoControl
              action={cambiarEstadoAction}
              id={proyecto.id}
              flujo="proyecto"
              estadoActual={proyecto.estado}
              pideFechaEntrega={!proyecto.fecha_entrega_real}
              bloqueos={bloqueosProyecto}
              ayuda={ayudaContent.proyecto.cambiarEstado}
            />
          </div>
        )}
      </Section>

      {/* Ficha */}
      <Section title="Información" ayuda={ayudaContent.proyecto.informacion} dataCy="proyecto-info">
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DataItem label="Cliente">
            {proyecto.cliente ? (
              <Link
                href="/clientes"
                className="text-accent transition-colors hover:text-primary hover:underline"
              >
                {proyecto.cliente.nombre}
              </Link>
            ) : (
              "—"
            )}
          </DataItem>
          <DataItem label="Tipo de servicio">{proyecto.tipo_servicio ?? "—"}</DataItem>
          <DataItem label="Responsable">
            {proyecto.responsable?.full_name ?? "Sin asignar"}
          </DataItem>
          <DataItem label="Ubicación">
            {[proyecto.provincia, proyecto.canton, proyecto.distrito]
              .filter(Boolean)
              .join(", ") || "—"}
          </DataItem>
          <DataItem label="Zona (KPI)">{proyecto.zona ?? "—"}</DataItem>
          <DataItem label="Inicio">{formatDate(proyecto.fecha_inicio)}</DataItem>
          <DataItem label="Entrega estimada">
            {formatDate(proyecto.fecha_estimada_entrega)}
          </DataItem>
          <DataItem label="Entrega real">{formatDate(proyecto.fecha_entrega_real)}</DataItem>
          <DataItem label="Monto a cobrar">{formatColones(proyecto.monto_cobrar)}</DataItem>
        </dl>
        {proyecto.descripcion && (
          <p className="mt-5 border-t border-border pt-4 text-body text-muted-foreground">
            {proyecto.descripcion}
          </p>
        )}
      </Section>

      {/* Subproyectos */}
      <Section
        title={`Subproyectos (${subproyectos.length})`}
        ayuda={ayudaContent.proyecto.subproyectos} dataCy="proyecto-subproyectos"
        action={
          canWrite ? (
            <SubproyectoDialog
              proyectoId={proyecto.id}
              canton={proyecto.canton}
              tipoServicio={proyecto.tipo_servicio}
            />
          ) : null
        }
      >
        {subproyectos.length === 0 ? (
          <p className="text-small text-muted-foreground">Sin subproyectos.</p>
        ) : (
          <>
          {canWrite && (
            <p
              className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-border pb-3 text-small text-muted-foreground"
              data-cy="subproyectos-ayudas"
            >
              <span className="inline-flex items-center gap-1.5">
                Estado del subproyecto
                <Ayuda
                  texto={ayudaContent.proyecto.estadoSubproyecto}
                  titulo="Estado del subproyecto"
                  dataCy="subproyecto-estado"
                />
              </span>
              <span className="inline-flex items-center gap-1.5">
                Estados de segundo plano
                <Ayuda
                  texto={ayudaContent.proyecto.estadosSecundarios}
                  titulo="Estados de segundo plano"
                  dataCy="subproyecto-secundarios"
                />
              </span>
              <span className="inline-flex items-center gap-1.5">
                Agregar trámites
                <Ayuda
                  texto={ayudaContent.proyecto.agregarTramites}
                  titulo="Agregar trámites"
                  dataCy="subproyecto-agregar-tramites"
                />
              </span>
            </p>
          )}
          <ul className="-my-2 flex flex-col divide-y divide-border">
            {subproyectos.map((s) => (
              <li
                key={s.id}
                data-cy={`subproyecto-row-${s.id}`}
                className="group flex flex-wrap items-center justify-between gap-3 py-2.5"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div>
                    <span className="text-body text-foreground">{s.nombre}</span>
                    {s.correcciones > 0 && (
                      <span
                        className="ml-2 rounded-sm border border-warning/30 bg-warning/8 px-1.5 py-0.5 text-small text-foreground"
                        data-cy={`subproyecto-correcciones-${s.id}`}
                      >
                        {s.correcciones === 1 ? "1 corrección" : `${s.correcciones} correcciones`}
                      </span>
                    )}
                    {s.descripcion && (
                      <span className="ml-2 text-small text-muted-foreground">{s.descripcion}</span>
                    )}
                  </div>
                  {canWrite ? (
                    <EstadosSecundariosControl
                      id={s.id}
                      activos={s.estados_secundarios}
                      dataCy={`subproyecto-secundarios-${s.id}`}
                    />
                  ) : (
                    s.estados_secundarios.length > 0 && (
                      <span className="text-small text-muted-foreground">
                        {s.estados_secundarios
                          .map((e) => SUBPROYECTO_ESTADO_SECUNDARIO_LABEL[e])
                          .join(" · ")}
                      </span>
                    )
                  )}
                </div>
                {/* items-start + alto fijo del badge: si el control de estado
                    muestra un motivo de bloqueo debajo, los botones quedan
                    alineados con el select y no con el centro del bloque. */}
                <div className="flex min-w-0 flex-wrap items-start gap-2">
                  <span className="flex h-8 items-center">
                    <EstadoSubproyectoBadge estado={s.estado} />
                  </span>
                  {canWrite && (
                    <EstadoControl
                      action={cambiarEstadoSubproyectoAction}
                      id={s.id}
                      flujo="subproyecto"
                      estadoActual={s.estado}
                      bloqueos={{ publico_inscrito: bloqueoCierreSub(s.id) }}
                      compact
                      dataCy={`subproyecto-estado-${s.id}`}
                    />
                  )}
                  {canWrite && !SUBPROYECTO_ESTADOS_TERMINADOS.includes(s.estado) && (
                    <AgregarTramitesDialog
                      proyectoId={proyecto.id}
                      canton={proyecto.canton}
                      tipoServicio={proyecto.tipo_servicio}
                      subproyecto={{ id: s.id, nombre: s.nombre }}
                    />
                  )}
                  {canWrite && (
                    <span className="flex items-center gap-2 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <EditarSubproyectoDialog subproyecto={s} />
                      <DeleteForm
                        action={deleteSubproyectoAction}
                        id={s.id}
                        entityLabel={`el subproyecto "${s.nombre}"`}
                        dataCy={`subproyecto-delete-${s.id}`}
                      />
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          </>
        )}
      </Section>

      {/* Eventos e indicaciones */}
      <Section
        title={`Eventos e indicaciones (${eventos.length})`}
        ayuda={ayudaContent.proyecto.eventos} dataCy="proyecto-eventos"
        action={canWrite ? <EventoDialog proyectoId={proyecto.id} /> : null}
      >
        {eventos.length === 0 ? (
          <p className="text-small text-muted-foreground">Sin eventos registrados.</p>
        ) : (
          <ul className="-my-2 flex flex-col divide-y divide-border">
            {eventos.map((e) => (
              <li
                key={e.id}
                data-cy={`evento-row-${e.id}`}
                className="group flex items-start justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="whitespace-pre-line text-body text-foreground">{e.descripcion}</p>
                  <p className="text-small text-muted-foreground">
                    {formatDate(e.fecha)} · {e.autor?.full_name ?? "—"}
                  </p>
                </div>
                {canWrite && (
                  <span className="shrink-0 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100">
                    <DeleteForm
                      action={deleteEventoAction}
                      id={e.id}
                      entityLabel="este evento"
                      dataCy={`evento-delete-${e.id}`}
                    />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Trámites */}
      <Section
        title={`Trámites (${tramites.length})`}
        ayuda={ayudaContent.proyecto.tramites} dataCy="proyecto-tramites"
        action={
          <div className="flex items-center gap-3">
            {canWrite && !cancelado && !cerrado && (
              <AgregarTramitesDialog
                proyectoId={proyecto.id}
                canton={proyecto.canton}
                tipoServicio={proyecto.tipo_servicio}
                subproyectos={subproyectos
                  .filter((s) => !SUBPROYECTO_ESTADOS_TERMINADOS.includes(s.estado))
                  .map((s) => ({ id: s.id, nombre: s.nombre }))}
              />
            )}
            <Link
              href="/tramites"
              className="inline-flex items-center gap-1 text-small font-medium text-accent hover:underline"
            >
              Ir a Trámites <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        }
      >
        {tramites.length === 0 ? (
          <p className="text-small text-muted-foreground">Sin trámites registrados.</p>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Entidad y tipo</Th>
                {subproyectos.length > 0 && <Th hideOnMobile>Subproyecto</Th>}
                <Th hideOnMobile>Expediente</Th>
                <Th hideOnMobile>Envío</Th>
                <Th hideOnMobile>Estado</Th>
              </tr>
            </thead>
            <tbody>
              {agruparSubtramites(tramites).map(({ tramite: t, anidado, esperando }) => {
                // Va dos veces (celular y escritorio): en celular la columna Estado se oculta.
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
                  <tr key={t.id} data-cy={`proyecto-tramite-${t.id}`}>
                    <Td className="text-foreground">
                      <span className={`flex items-start gap-1.5 ${anidado ? "pl-5" : ""}`}>
                        {anidado && (
                          <CornerDownRight
                            className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {anidado && <span className="sr-only">Sub-trámite: </span>}
                          {t.entidad}
                          {/* El tipo, debajo (como en /tramites): en su propia
                              columna no quedaba lugar para cambiar el estado. */}
                          <span className="block text-small text-muted-foreground">
                            {TRAMITE_TIPO_LABEL[t.tipo_tramite]}
                          </span>
                          {esperando.length > 0 && (
                            <span
                              className="block text-small font-medium text-warning"
                              data-cy={`proyecto-tramite-esperando-${t.id}`}
                            >
                              Esperando: {esperando.map((e) => TRAMITE_TIPO_LABEL[e]).join(", ")}
                            </span>
                          )}
                        </span>
                      </span>
                      {/* En celulares el estado va apilado: junto a un visado anidado
                          la insignia no cabía en una segunda columna. */}
                      <MobileOnly>
                        {t.subproyecto && (
                          <span className={anidado ? "block pl-[2.625rem]" : "block"}>
                            {t.subproyecto.nombre}
                          </span>
                        )}
                        <span className={`mt-1.5 block ${anidado ? "pl-[2.625rem]" : ""}`}>
                          <EstadoTramiteBadge estado={t.estado} />
                        </span>
                        {canWrite && (
                          // max-w-52: "Aplicar" siempre debajo del select, como en
                          // /tramites; si no, iba al lado o debajo según la sangría.
                          <span className={`mt-2 block max-w-52 ${anidado ? "ml-[2.625rem]" : ""}`}>
                            {cambiarEstado(`proyecto-tramite-estado-m-${t.id}`)}
                          </span>
                        )}
                      </MobileOnly>
                    </Td>
                    {subproyectos.length > 0 && (
                      <Td hideOnMobile className="text-muted-foreground">
                        {t.subproyecto?.nombre ?? "—"}
                      </Td>
                    )}
                    <Td hideOnMobile className="whitespace-nowrap tabular-nums">
                      {t.numero_expediente ?? "—"}
                    </Td>
                    <Td hideOnMobile className="whitespace-nowrap text-muted-foreground">
                      {formatDate(t.fecha_envio)}
                    </Td>
                    <Td hideOnMobile>
                      <div className="flex flex-col items-start gap-2">
                        <EstadoTramiteBadge estado={t.estado} />
                        {canWrite && cambiarEstado(`proyecto-tramite-estado-${t.id}`)}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {/* Cobro */}
      <Section
        title="Cobro"
        ayuda={ayudaContent.proyecto.cobro} dataCy="proyecto-cobro"
        action={
          <Link
            href={`/cobros/${proyecto.id}`}
            className="inline-flex items-center gap-1 text-small font-medium text-accent hover:underline"
          >
            Gestionar <ChevronRight className="h-4 w-4" />
          </Link>
        }
      >
        <dl className="grid gap-5 sm:grid-cols-3">
          <DataItem label="Monto a cobrar">{formatColones(cobro?.monto_cobrar ?? null)}</DataItem>
          <DataItem label="Total pagado">{formatColones(cobro?.total_pagado ?? 0)}</DataItem>
          <DataItem label="Saldo pendiente">
            <span
              className={
                (cobro?.saldo_pendiente ?? 0) > 0 ? "text-foreground" : "text-success"
              }
            >
              {formatColones(cobro?.saldo_pendiente ?? null)}
            </span>
          </DataItem>
        </dl>
      </Section>

      {/* Archivos (CSV subidos desde la bitácora) */}
      <Section title={`Archivos (${archivos.length})`} ayuda={ayudaContent.proyecto.archivos} dataCy="proyecto-archivos">
        {archivos.length === 0 ? (
          <p className="text-small text-muted-foreground">
            Sin archivos. Se suben desde el formulario de bitácora.
          </p>
        ) : (
          <ul className="-my-2 flex flex-col divide-y divide-border">
            {archivos.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-body text-foreground">{a.nombre_archivo}</p>
                    <p className="text-small text-muted-foreground">
                      {a.subido_por?.full_name ?? "—"} · {formatDate(a.created_at)}
                      {a.tamano_bytes ? ` · ${(a.tamano_bytes / 1024).toFixed(0)} KB` : ""}
                    </p>
                  </div>
                </div>
                {a.url && (
                  <a
                    href={a.url}
                    download={a.nombre_archivo}
                    data-cy={`archivo-descargar-${a.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-small font-medium text-accent hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" /> Descargar
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Bitácora reciente */}
      <Section
        title="Bitácora reciente"
        ayuda={ayudaContent.proyecto.bitacora} dataCy="proyecto-bitacora"
        action={
          <Link
            href="/bitacora"
            className="inline-flex items-center gap-1 text-small font-medium text-accent hover:underline"
          >
            Ver toda <ChevronRight className="h-4 w-4" />
          </Link>
        }
      >
        {bitacora.length === 0 ? (
          <p className="text-small text-muted-foreground">Sin entradas de bitácora.</p>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Fecha</Th>
                <Th>Actividad</Th>
                <Th hideOnMobile>Trabajador</Th>
                <Th hideOnMobile>Equipo</Th>
              </tr>
            </thead>
            <tbody>
              {bitacora.map((b) => (
                <tr key={b.id}>
                  <Td className="whitespace-nowrap text-muted-foreground">
                    {formatDate(b.fecha)}
                  </Td>
                  <Td className="text-foreground">
                    {b.actividad}
                    {b.evento && (
                      <span
                        className="mt-1 block line-clamp-2 text-small text-muted-foreground"
                        data-cy={`proyecto-bitacora-evento-${b.id}`}
                      >
                        Evento {formatDate(b.evento.fecha)}: {b.evento.descripcion}
                      </span>
                    )}
                    {b.trabajador && <MobileOnly>{b.trabajador.full_name}</MobileOnly>}
                  </Td>
                  <Td hideOnMobile className="text-muted-foreground">
                    {b.trabajador?.full_name ?? "—"}
                  </Td>
                  <Td hideOnMobile className="text-muted-foreground">
                    {b.equipo_utilizado ?? "—"}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>
    </div>
  );
}
