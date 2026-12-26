import { Soles } from "@/components/soles";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Cifra, PageHeader } from "@/components/page-header";
import { Card, cx } from "@/components/ui";
import { getProyeccion } from "@/lib/data";
import { sumarMeses, type MesAnio } from "@/lib/fechas";
import { formatSoles, nombreMes } from "@/lib/format";
import type { MesProyeccion } from "@/lib/proyeccion";
import { PlanForm } from "./plan-form";

export const metadata: Metadata = { title: "Proyección" };

export default function ProyeccionPage({ searchParams }: PageProps<"/proyeccion">) {
  return (
    <div className="flex flex-col gap-5 pb-6">
      <PageHeader
        title="Proyección"
        subtitle="Cuánto tendrás ahorrado y si te alcanza para tus metas"
        mobileBack={{ href: "/mas", label: "Mi plata" }}
      />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-surface-muted" />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const clave = (m: MesAnio) => `${m.anio}-${String(m.mes).padStart(2, "0")}`;

function leerMes(valor: unknown): MesAnio | undefined {
  const match = typeof valor === "string" && /^(\d{4})-(0[1-9]|1[0-2])$/.exec(valor);
  return match ? { anio: Number(match[1]), mes: Number(match[2]) } : undefined;
}

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const p = await getProyeccion(leerMes(sp.hasta));
  const alcanza = p.restante >= 0;
  const opcionesHasta = [3, 6, 12].map((n) => sumarMeses(p.desde, n - 1));

  return (
    <div className="flex flex-col gap-5 lg:gap-8">
        <div className="flex flex-col gap-4">
          <Cifra
            label={`${p.metas.length > 0 ? "Después de cubrir tus metas, en" : "En"} ${nombreMes(p.hasta.mes).toLowerCase()} te ${alcanza ? "sobrarían" : "faltarían"}`}
            className={alcanza ? "text-success" : "text-danger"}
          >
            <Soles value={Math.abs(p.restante)} />
          </Cifra>
          <Barras meses={p.meses} meta={p.totalMetas} />
        </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="flex min-w-0 flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted">Proyectar hasta</h2>
          <div className="flex flex-wrap gap-2">
            {[p.porDefecto, ...opcionesHasta]
              .filter((m, i, arr) => arr.findIndex((x) => clave(x) === clave(m)) === i)
              .sort((a, b) => clave(a).localeCompare(clave(b)))
              .map((m) => (
                <Link
                  key={clave(m)}
                  href={`/proyeccion?hasta=${clave(m)}`}
                  className={cx(
                    "flex min-h-10 items-center rounded-full border px-3.5 text-sm",
                    clave(m) === clave(p.hasta) ? "border-accent bg-accent-soft font-medium text-accent" : "border-border bg-surface",
                  )}
                >
                  {nombreMes(m.mes)} {m.anio}
                </Link>
              ))}
          </div>
          <form action="/proyeccion" className="flex gap-2">
            <input
              type="month"
              name="hasta"
              defaultValue={clave(p.hasta)}
              min={clave(p.desde)}
              aria-label="Otro mes"
              className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-border bg-surface px-3 outline-none focus:border-accent"
            />
            <button type="submit" className="min-h-11 rounded-[10px] border border-border bg-surface px-4 text-sm font-medium">
              Ver
            </button>
          </form>
        </section>

        <div className="max-lg:hidden">
          <PlanForm ahorroActual={p.ahorroActual} gastoMensual={p.gastoMensual} />
        </div>
        </div>
        {/* Desglose al estilo de la hoja de Excel */}
        <Card flush className="divide-y divide-border text-sm">
          <Fila label="Dinero libre" detalle="Sin contar lo que ya separaste para metas" detalleTono="muted" valor={p.ahorroActual} />
          {p.porCobrarVencido > 0 && (
            <Fila label="Te deben de tu sueldo" detalle="Meses pasados sin cobrar" detalleTono="muted" valor={p.porCobrarVencido} signo="+" href="/ingresos" />
          )}
          {p.tieneIngresos ? (
            <Fila
              label={`Ingresos de ${p.meses.length} ${p.meses.length === 1 ? "mes" : "meses"}`}
              detalle={`${nombreMes(p.desde.mes)} a ${nombreMes(p.hasta.mes).toLowerCase()}, lo que falta cobrar`}
              detalleTono="muted"
              valor={p.ingresosFuturos}
              signo="+"
              href="/ingresos"
            />
          ) : (
            <Link href="/ingresos/nuevo" className="flex min-h-12 items-center px-4 py-2 text-accent">
              Agrega tu sueldo para proyectar tus ingresos
            </Link>
          )}
          {p.gastoMensual > 0 && (
            <Fila
              label="Gastos fijos"
              detalle={`${formatSoles(p.gastoMensual)} × ${p.meses.length}`}
              detalleTono="muted"
              valor={p.gastos}
              signo="−"
            />
          )}
          {p.meDeben > 0 && <Fila label="Te deben (deudas)" valor={p.meDeben} signo="+" href="/deudas" />}
          {p.debo > 0 && <Fila label="Debes" valor={p.debo} signo="−" href="/deudas" />}
          <Fila label="Total" valor={p.total} destacado />
          {p.metas.map((m) => (
            <Fila
              key={m.id}
              label={`${m.nombre} (lo que falta)`}
              detalle={`${m.separado ? `Ya tienes ${formatSoles(m.separado)} · ` : ""}${m.cubiertaEn ? `cubierta en ${nombreMes(m.cubiertaEn.mes).toLowerCase()} ${m.cubiertaEn.anio}` : "no se cubre en este plazo"}`}
              detalleTono={m.cubiertaEn ? "success" : "danger"}
              valor={m.falta}
              signo="−"
              href={`/metas/${m.id}`}
            />
          ))}
          {p.metas.length === 0 && (
            <p className="px-4 py-3 text-muted">
              No tienes metas pendientes.{" "}
              <Link href="/metas/nueva" className="text-accent">
                Crear una
              </Link>
            </p>
          )}
          <Fila label={alcanza ? "Restante" : "Faltante"} valor={Math.abs(p.restante)} destacado tono={alcanza ? "success" : "danger"} />
        </Card>
        <div className="lg:hidden">
          <PlanForm ahorroActual={p.ahorroActual} gastoMensual={p.gastoMensual} />
        </div>
      </div>
    </div>
  );
}

// Cuánto tendrías cada mes, con la línea de lo que falta para tus metas.
function Barras({ meses, meta }: { meses: MesProyeccion[]; meta: number }) {
  const maximo = Math.max(...meses.map((m) => m.acumulado), meta, 1) * 1.05;
  const alcanza = meses.find((m) => m.acumulado >= meta);
  // Con muchos meses, solo algunas etiquetas para que no se encimen.
  const paso = Math.ceil(meses.length / 12);
  return (
    <div>
      <div className="relative flex h-32 items-end gap-1 md:h-56 md:gap-2 border-b border-border">
        {meses.map((m) => (
          <div
            key={clave(m)}
            role="img"
            aria-label={`${nombreMes(m.mes)} ${m.anio}: ${formatSoles(m.acumulado)}`}
            className={cx("min-w-0 flex-1 rounded-t-md", m.acumulado >= meta ? "bg-accent" : "bg-accent/35")}
            style={{ height: `${Math.max(0, (m.acumulado / maximo) * 100)}%` }}
          />
        ))}
        {meta > 0 && (
          <div className="absolute inset-x-0 border-t-2 border-dashed border-foreground" style={{ bottom: `${(meta / maximo) * 100}%` }} aria-hidden />
        )}
      </div>
      <div className="flex gap-1 pt-1.5 md:gap-2" aria-hidden>
        {meses.map((m, i) => (
          <span key={clave(m)} className="min-w-0 flex-1 text-center text-xs whitespace-nowrap text-muted">
            {i % paso === 0 && nombreMes(m.mes).slice(0, 3).toLowerCase()}
            {/* En escritorio cabe también el monto de cada mes. */}
            {meses.length <= 8 && (
              <span className="block text-[13px] font-medium text-foreground max-lg:hidden">{formatSoles(m.acumulado)}</span>
            )}
          </span>
        ))}
      </div>
      {meta > 0 && (
        <p className="pt-2 text-[13px] text-muted">
          La línea marca los {formatSoles(meta)} que faltan para tus metas.{" "}
          {alcanza ? `Los alcanzas en ${nombreMes(alcanza.mes).toLowerCase()}.` : "En este plazo no los alcanzas."}
        </p>
      )}
    </div>
  );
}

function Fila({
  label,
  valor,
  signo,
  destacado,
  tono,
  detalle,
  detalleTono,
  href,
}: {
  label: string;
  valor: number;
  signo?: "+" | "−";
  destacado?: boolean;
  tono?: "success" | "danger";
  detalle?: string;
  detalleTono?: "success" | "danger" | "muted";
  href?: string;
}) {
  const contenido = (
    <>
      <div className="min-w-0 flex-1">
        <p className={cx("truncate", destacado && "font-medium")}>{label}</p>
        {detalle && (
          <p className={cx("text-xs", detalleTono === "danger" ? "text-danger" : detalleTono === "muted" ? "text-muted" : "text-success")}>
            {detalle}
          </p>
        )}
      </div>
      <span
        className={cx(
          "shrink-0 tabular-nums",
          destacado && "font-medium",
          tono === "success" && "text-success",
          tono === "danger" && "text-danger",
          signo === "−" && !tono && "text-muted",
        )}
      >
        {signo && `${signo} `}
        {formatSoles(valor)}
      </span>
    </>
  );
  const clase = cx("flex min-h-12 items-center gap-3 px-4 py-2", destacado && "bg-surface-muted/60");
  return href ? (
    <Link href={href} className={cx(clase, "active:bg-surface-muted")}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}
