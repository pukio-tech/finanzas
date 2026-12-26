import { Soles } from "@/components/soles";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CircleCheck, Plus, Target } from "lucide-react";
import { CategoriaIcono } from "@/components/categoria-icono";
import { PageHeader } from "@/components/page-header";
import { Card, ProgressBar, cx } from "@/components/ui";
import { getMetas } from "@/lib/data";
import { mesesHasta } from "@/lib/fechas";
import { formatSoles, nombreMes } from "@/lib/format";

export const metadata: Metadata = { title: "Metas" };

export default function MetasPage({ searchParams }: PageProps<"/metas">) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <PageHeader
        title="Metas"
        subtitle="Lo que quieres comprar o pagar, y cuánto te falta"
        action={
          <Link
            href="/metas/nueva"
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] bg-accent px-3.5 text-sm font-medium text-accent-foreground"
          >
            <Plus className="size-4" aria-hidden />
            Nueva
          </Link>
        }
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Lista({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [metas, sp] = await Promise.all([getMetas(), searchParams]);
  // Desde "Anotar": tocar una meta abre directo la hoja para separar dinero.
  const separar = sp.separar === "1";
  const activas = metas.filter((m) => m.estado === "ACTIVA");
  const cerradas = metas.filter((m) => m.estado !== "ACTIVA");
  const totalSeparado = Math.round(activas.reduce((s, m) => s + m.aportado, 0) * 100) / 100;
  const totalFalta = Math.round(activas.reduce((s, m) => s + m.falta, 0) * 100) / 100;

  if (metas.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Target className="size-6" aria-hidden />
        </span>
        <div>
          <p className="font-medium">Crea tu primera meta</p>
          <p className="mt-1 text-sm text-muted">Por ejemplo, una laptop o la matrícula de la universidad</p>
        </div>
        <Link href="/metas/nueva" className="mt-1 flex min-h-11 items-center rounded-[10px] bg-accent px-4 font-medium text-accent-foreground">
          Crear meta
        </Link>
      </Card>
    );
  }

  return (
    <>
      {activas.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:flex md:gap-16">
          <div>
            <p className="text-sm text-muted">Ya separaste</p>
            <p className="text-2xl font-medium tracking-tight md:text-[32px] md:leading-10"><Soles value={totalSeparado} /></p>
          </div>
          <div>
            <p className="text-sm text-muted">Te falta</p>
            <p className="text-2xl font-medium tracking-tight md:text-[32px] md:leading-10"><Soles value={totalFalta} /></p>
          </div>
        </div>
      )}
      {separar && activas.length > 0 && <p className="font-medium">¿Para cuál meta quieres separar?</p>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        {activas.map((m) => {
          const pct = m.objetivo > 0 ? (m.aportado / m.objetivo) * 100 : 0;
          const lista = m.falta === 0;
          const porMes = m.fechaObjetivo && !lista ? m.falta / mesesHasta(m.fechaObjetivo) : null;
          return (
            <Link key={m.id} href={`/metas/${m.id}${separar ? "?abrir=separar" : ""}`} className="active:scale-[0.99]">
              <Card className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                    <CategoriaIcono nombre={m.icono} fallback={Target} className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{m.nombre}</p>
                    <p className="truncate text-[13px] leading-4 text-muted">
                      {lista ? (
                        "Ya juntaste todo"
                      ) : porMes !== null && m.fechaObjetivo ? (
                        <><Soles value={Math.ceil(porMes * 100) / 100} /> al mes hasta {nombreMes(m.fechaObjetivo.getUTCMonth() + 1).toLowerCase()}</>
                      ) : (
                        "Sin fecha"
                      )}
                    </p>
                  </div>
                  <span className={cx("shrink-0 font-medium", lista ? "text-success" : "text-xl")}>
                    {lista ? "Completa" : `${Math.floor(pct)}%`}
                  </span>
                </div>
                <ProgressBar value={pct} />
                <div className="flex justify-between gap-2 text-sm">
                  <span className="text-muted">
                    <Soles value={m.aportado} /> de <Soles value={m.objetivo} />
                  </span>
                  {!lista && <span className="font-medium">Faltan {formatSoles(m.falta)}</span>}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {cerradas.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-medium text-muted">Cumplidas y canceladas</h2>
          <Card flush className="divide-y divide-border">
            {cerradas.map((m) => (
              <Link key={m.id} href={`/metas/${m.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-surface-muted">
                <CircleCheck className={cx("size-4.5 shrink-0", m.estado === "COMPLETADA" ? "text-success" : "text-muted")} aria-hidden />
                <span className={cx("min-w-0 flex-1 truncate", m.estado === "CANCELADA" && "text-muted line-through")}>{m.nombre}</span>
                <span className="shrink-0 text-sm text-muted"><Soles value={m.objetivo} /></span>
              </Link>
            ))}
          </Card>
        </section>
      )}
    </>
  );
}
