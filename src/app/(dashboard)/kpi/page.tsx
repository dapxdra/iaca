import Link from "next/link";
import { CalendarCheck, CheckCircle2, FolderKanban, Layers } from "lucide-react";
import { dashboardPages, ayudaContent } from "@/config/site";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  getKpiProyectos,
  getKpiTiposServicio,
  getKpiZonas,
  resumirKpi,
} from "@/services/kpi.service";
import { DashboardPageHeader } from "../_components/page-header";
import { Section } from "@/components/ui/section";
import { StatCard } from "@/components/ui/stat-card";
import { TableWrap, Th, Td, EmptyRow, MobileOnly } from "@/components/ui/table";
import { EstadoProyectoBadge } from "@/components/ui/badge";
import { ProyectosPorZonaChart, CicloPorZonaChart, ProyectosPorServicioChart } from "./kpi-charts";

export const dynamic = "force-dynamic";

function EntregaTag({ v }: { v: boolean | null }) {
  if (v === null) return <span className="text-muted-foreground">—</span>;
  return v ? (
    <span className="inline-flex items-center gap-1 text-small font-medium text-success">
      <CheckCircle2 className="h-3.5 w-3.5" /> A tiempo
    </span>
  ) : (
    <span className="text-small font-medium text-danger">Tarde</span>
  );
}

export default async function KpiPage() {
  await requireRole(["admin", "oficina"]);
  const [proyectos, zonas, tiposServicio] = await Promise.all([
    getKpiProyectos(),
    getKpiZonas(),
    getKpiTiposServicio(),
  ]);
  const resumen = resumirKpi(proyectos);

  return (
    <div data-cy="page-kpi" className="flex animate-fade-in flex-col gap-6">
      <DashboardPageHeader content={dashboardPages.kpi} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Proyectos" value={resumen.totalProyectos} icon={FolderKanban} />
        <StatCard label="Activos" value={resumen.activos} icon={Layers} tone="accent" />
        <StatCard label="Cerrados" value={resumen.cerrados} icon={CheckCircle2} tone="positive" />
        <StatCard
          label="Cumplimiento de entrega"
          value={resumen.cumplimientoPct === null ? "—" : `${resumen.cumplimientoPct}%`}
          icon={CalendarCheck}
          tone={
            resumen.cumplimientoPct === null
              ? "neutral"
              : resumen.cumplimientoPct >= 70
                ? "positive"
                : "warn"
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Proyectos por zona" ayuda={ayudaContent.kpi.porZona} dataCy="kpi-zona">
          <ProyectosPorZonaChart zonas={zonas} />
        </Section>
        <Section title="Ciclo promedio por zona (días)" ayuda={ayudaContent.kpi.ciclo} dataCy="kpi-ciclo">
          <CicloPorZonaChart zonas={zonas} />
        </Section>
      </div>

      <Section title="Detalle por zona" ayuda={ayudaContent.kpi.detalleZona} dataCy="kpi-tabla-zona">
        <TableWrap>
          <thead>
            <tr>
              <Th>Zona</Th>
              <Th numeric>Proyectos</Th>
              <Th numeric>Activos</Th>
              <Th numeric hideOnMobile>Cerrados</Th>
              <Th numeric>Ciclo prom. (días)</Th>
            </tr>
          </thead>
          <tbody>
            {zonas.length === 0 ? (
              <EmptyRow colSpan={5}>Sin datos.</EmptyRow>
            ) : (
              zonas.map((z) => (
                <tr key={z.zona ?? "sin-zona"}>
                  <Td className="text-foreground">{z.zona ?? "Sin zona"}</Td>
                  <Td numeric>{z.total_proyectos}</Td>
                  <Td numeric>{z.proyectos_activos}</Td>
                  <Td numeric hideOnMobile>{z.proyectos_cerrados}</Td>
                  <Td numeric>
                    {z.promedio_dias_ciclo === null ? "—" : Math.round(z.promedio_dias_ciclo)}
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </TableWrap>
      </Section>

      {/* Lado a lado recién desde 1400 px: en media pantalla, las cinco columnas
          de la tabla no caben a 1280. */}
      <div className="grid gap-6 min-[1400px]:grid-cols-2">
        <Section title="Proyectos por tipo de servicio" ayuda={ayudaContent.kpi.porServicio} dataCy="kpi-servicio">
          <ProyectosPorServicioChart tipos={tiposServicio} />
        </Section>
        <Section title="Detalle por tipo de servicio" ayuda={ayudaContent.kpi.detalleServicio} dataCy="kpi-tabla-servicio">
          <TableWrap>
            <thead>
              <tr>
                <Th>Tipo de servicio</Th>
                {/* En celulares ya lo muestra el gráfico de arriba; con él la tabla no cabía. */}
                <Th numeric hideOnMobile>Proyectos</Th>
                <Th numeric hideOnMobile>Activos</Th>
                <Th numeric>A tiempo</Th>
                <Th numeric>Ciclo prom. (días)</Th>
              </tr>
            </thead>
            <tbody>
              {tiposServicio.length === 0 ? (
                <EmptyRow colSpan={5}>Sin datos.</EmptyRow>
              ) : (
                tiposServicio.map((t) => {
                  const conEntrega = t.entregados_a_tiempo + t.entregados_tarde;
                  return (
                    <tr key={t.tipo_servicio ?? "sin-tipo"}>
                      <Td className="text-foreground">{t.tipo_servicio ?? "Sin tipo"}</Td>
                      <Td numeric hideOnMobile>{t.total_proyectos}</Td>
                      <Td numeric hideOnMobile>{t.proyectos_activos}</Td>
                      <Td numeric>
                        {conEntrega === 0
                          ? "—"
                          : `${Math.round((t.entregados_a_tiempo / conEntrega) * 100)}%`}
                      </Td>
                      <Td numeric>
                        {t.promedio_dias_ciclo === null ? "—" : Math.round(t.promedio_dias_ciclo)}
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </TableWrap>
        </Section>
      </div>

      <Section title="Detalle por proyecto" ayuda={ayudaContent.kpi.detalleProyecto} dataCy="kpi-tabla-proyecto">
        <TableWrap>
          <thead>
            <tr>
              <Th>Código</Th>
              <Th hideOnMobile>Zona</Th>
              <Th hideOnMobile>Estado</Th>
              <Th numeric hideOnMobile>Subproy.</Th>
              <Th numeric hideOnMobile>Bitácora</Th>
              <Th numeric hideOnMobile>Puntos</Th>
              <Th hideOnMobile>Entrega est.</Th>
              <Th>Entrega</Th>
            </tr>
          </thead>
          <tbody>
            {proyectos.length === 0 ? (
              <EmptyRow colSpan={8}>Sin proyectos.</EmptyRow>
            ) : (
              proyectos.map((p) => (
                <tr key={p.proyecto_id}>
                  <Td className="whitespace-nowrap">
                    <Link
                      href={`/proyectos/${p.proyecto_id}`}
                      className="tabular-nums text-accent transition-colors hover:text-primary hover:underline"
                    >
                      {p.codigo}
                    </Link>
                    {/* Estado apilado en celulares: en su columna la tabla no cabía. */}
                    <MobileOnly>
                      <span className="mt-1 block">
                        <EstadoProyectoBadge estado={p.estado} />
                      </span>
                    </MobileOnly>
                  </Td>
                  <Td hideOnMobile className="text-muted-foreground">{p.zona ?? "—"}</Td>
                  <Td hideOnMobile>
                    <EstadoProyectoBadge estado={p.estado} />
                  </Td>
                  <Td numeric hideOnMobile>{p.total_subproyectos}</Td>
                  <Td numeric hideOnMobile>{p.total_entradas_bitacora}</Td>
                  <Td numeric hideOnMobile>{p.total_puntos}</Td>
                  <Td hideOnMobile className="whitespace-nowrap text-muted-foreground">
                    {formatDate(p.fecha_estimada_entrega)}
                  </Td>
                  <Td>
                    <EntregaTag v={p.entregado_a_tiempo} />
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </TableWrap>
      </Section>
    </div>
  );
}
