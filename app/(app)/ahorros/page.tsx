import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, PiggyBank, Plus } from "lucide-react";
import { BancoLogo } from "@/components/banco-logo";
import { Cifra, PageHeader } from "@/components/page-header";
import { Soles } from "@/components/soles";
import { Card, cx } from "@/components/ui";
import { getCuentas } from "@/lib/data";
import { formatFechaCorta, formatSoles } from "@/lib/format";

export const metadata: Metadata = { title: "Ahorros" };

export default function AhorrosPage({ searchParams }: PageProps<"/ahorros">) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <PageHeader
        title="Ahorros"
        subtitle="Plata que juntas aparte, sin monto fijo al mes"
        mobileBack={{ href: "/mas", label: "Mi plata" }}
        mobileAction={
          <Link href="/ahorros/nueva" aria-label="Nueva cuenta" className="flex size-11 items-center justify-center">
            <Plus className="size-6" aria-hidden />
          </Link>
        }
        action={
          <Link
            href="/ahorros/nueva"
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] bg-accent px-3.5 text-sm font-medium text-accent-foreground"
          >
            <Plus className="size-4" aria-hidden />
            Nueva
          </Link>
        }
      />
      <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-surface-muted" />}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Lista({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [cuentas, sp] = await Promise.all([getCuentas(), searchParams]);
  // Desde "Anotar": con una sola cuenta abre directo la entrada; con varias, eliges cuál.
  const agregar = sp.agregar === "1";
  if (agregar && cuentas.length === 1) redirect(`/ahorros/${cuentas[0].id}?abrir=entrada`);

  if (cuentas.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <PiggyBank className="size-6" aria-hidden />
        </span>
        <div>
          <p className="font-medium">Crea tu primera cuenta</p>
          <p className="mt-1 text-sm text-muted">Por ejemplo PEYA o tus detracciones: agregas la plata cuando te llega</p>
        </div>
        <Link href="/ahorros/nueva" className="mt-1 flex min-h-11 items-center rounded-[10px] bg-accent px-4 font-medium text-accent-foreground">
          Nueva cuenta
        </Link>
      </Card>
    );
  }

  const total = cuentas.reduce((t, c) => t + Math.round(c.saldo * 100), 0) / 100;
  const esteMes = cuentas.reduce((t, c) => t + Math.round(c.entroEsteMes * 100), 0) / 100;

  const ultimos = cuentas
    .flatMap((c) => c.movimientos.map((m) => ({ ...m, cuenta: c.nombre, cuentaId: c.id })))
    .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Cifra label="Total en tus cuentas">
          <Soles value={total} />
        </Cifra>
        <p className={cx("text-sm", esteMes > 0 ? "text-success" : "text-muted")}>
          {esteMes > 0 ? `+ ${formatSoles(esteMes)} este mes` : "Nada este mes"}
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-8">
      <section className="flex flex-col gap-2">
        <h2 className="font-medium">{agregar ? "¿A qué cuenta entró?" : "Cuentas"}</h2>
        <Card flush className="divide-y divide-border">
          {cuentas.map((c) => (
            <Link
              key={c.id}
              href={`/ahorros/${c.id}${agregar ? "?abrir=entrada" : ""}`}
              className="flex min-h-16 items-center gap-3 px-4 py-2.5 active:bg-surface-muted"
            >
              <BancoLogo banco={c.banco} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px]">{c.nombre}</span>
                <span className="block text-[13px] leading-4 text-muted">
                  {c.entroEsteMes > 0 ? `+ ${formatSoles(c.entroEsteMes)} este mes` : "Nada este mes"}
                </span>
              </span>
              <span className="shrink-0 text-[15px] font-medium"><Soles value={c.saldo} /></span>
              <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
            </Link>
          ))}
        </Card>
      </section>
      {ultimos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-medium">Últimos movimientos</h2>
          <Card flush className="divide-y divide-border">
            {ultimos.map((m) => {
              const entrada = m.tipo === "ENTRADA";
              return (
                <Link key={m.id} href={`/ahorros/${m.cuentaId}`} className="flex min-h-16 items-center gap-3 px-4 py-2.5 active:bg-surface-muted">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{m.nota ?? (entrada ? "Entrada" : "Salida")}</span>
                    <span className="block truncate text-[13px] leading-4 text-muted">{formatFechaCorta(m.fecha)}, {m.cuenta}</span>
                  </span>
                  <span className={cx("shrink-0 text-[15px] font-medium", entrada && "text-success")}>
                    {entrada ? "+" : "−"} <Soles value={m.monto} />
                  </span>
                </Link>
              );
            })}
          </Card>
        </section>
      )}
      </div>
    </div>
  );
}
