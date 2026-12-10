import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getProyecto } from "@/services/proyectos.service";
import { listTramitesCliente } from "@/services/tramites.service";
import { TRAMITE_TIPO_LABEL } from "@/lib/proyecto-flujo";
import { Section, DataItem } from "@/components/ui/section";
import { EstadoProyectoBadge, EstadoTramiteBadge } from "@/components/ui/badge";
import { ProyectoEtapas } from "@/components/proyecto-etapas";
import { ayudaContent } from "@/config/site";

export const dynamic = "force-dynamic";

/**
 * Ficha de proyecto para el rol `cliente` — puramente informativa: estado,
 * fechas y el avance de sus trámites. Nada de cobros, bitácora ni notas
 * internas de los trámites (eso es operativo). RLS (0005_...) ya garantiza
 * que `getProyecto` solo devuelve la fila si es uno de sus proyectos, y
 * `vw_tramites_cliente` (0011_...) solo expone sus trámites.
 */
export default async function MiProyectoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }] = await Promise.all([params, requireRole(["cliente"])]);
  const [proyecto, tramites] = await Promise.all([getProyecto(id), listTramitesCliente(id)]);
  if (!proyecto) notFound();

  return (
    <div
      data-cy="page-mi-proyecto-detalle"
      className="flex animate-fade-in flex-col gap-6"
    >
      <div>
        <Link
          href="/mis-proyectos"
          className="inline-flex items-center gap-1.5 text-small text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Mis proyectos
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-h3 font-semibold tabular-nums text-foreground">
            {proyecto.codigo}
          </h1>
          <EstadoProyectoBadge estado={proyecto.estado} />
        </div>
        <p className="mt-1 text-body text-muted-foreground">
          {proyecto.nombre}
        </p>
      </div>

      <Section title="Avance del proyecto" ayuda={ayudaContent.portal.avance} dataCy="mi-proyecto-flujo">
        <ProyectoEtapas estado={proyecto.estado} dataCy="mi-proyecto-etapas" />
        {proyecto.estado === "cancelado" && (
          <p className="mt-4 rounded-md border border-danger/30 bg-danger/8 px-3 py-2 text-small font-medium text-danger">
            Este proyecto fue cancelado.
          </p>
        )}
      </Section>

      <Section title="Información" ayuda={ayudaContent.portal.informacion} dataCy="mi-proyecto-info">
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DataItem label="Tipo de servicio">
            {proyecto.tipo_servicio ?? "—"}
          </DataItem>
          <DataItem label="Responsable de IACA">
            {proyecto.responsable?.full_name ?? "Sin asignar"}
          </DataItem>
          <DataItem label="Ubicación">
            {[proyecto.provincia, proyecto.canton, proyecto.distrito]
              .filter(Boolean)
              .join(", ") || "—"}
          </DataItem>
          <DataItem label="Inicio">
            {formatDate(proyecto.fecha_inicio)}
          </DataItem>
          <DataItem label="Entrega estimada">
            {formatDate(proyecto.fecha_estimada_entrega)}
          </DataItem>
          <DataItem label="Entrega real">
            {formatDate(proyecto.fecha_entrega_real)}
          </DataItem>
        </dl>
        {proyecto.descripcion && (
          <p className="mt-5 border-t border-border pt-4 text-body text-muted-foreground">
            {proyecto.descripcion}
          </p>
        )}
      </Section>

      <Section title="Trámites" ayuda={ayudaContent.portal.tramites} dataCy="mi-proyecto-tramites">
        {tramites.length === 0 ? (
          <p className="text-body text-muted-foreground">
            Todavía no hay trámites registrados para este proyecto.
          </p>
        ) : (
          <ul className="-my-4 divide-y divide-border">
            {tramites.map((t) => (
              <li
                key={t.id}
                data-cy={`mi-proyecto-tramite-${t.id}`}
                className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{TRAMITE_TIPO_LABEL[t.tipo_tramite]}</p>
                  <p className="text-small text-muted-foreground">
                    {[
                      t.entidad,
                      t.subproyecto_nombre,
                      t.numero_expediente && `Exp. ${t.numero_expediente}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-1 text-small tabular-nums text-muted-foreground">
                    Enviado: {formatDate(t.fecha_envio)} · Última revisión:{" "}
                    {formatDate(t.fecha_ultima_revision)}
                  </p>
                </div>
                <EstadoTramiteBadge estado={t.estado} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
