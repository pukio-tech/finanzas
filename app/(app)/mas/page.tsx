import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Banknote, ChartLine, ChevronRight, HandCoins, PiggyBank } from "lucide-react";
import { Cifra, PageHeader } from "@/components/page-header";
import { Soles } from "@/components/soles";
import { Card, cx } from "@/components/ui";
import { getProyeccion, getResumen } from "@/lib/data";
import { formatSoles, nombreMes } from "@/lib/format";

export const metadata: Metadata = { title: "Mi plata" };

export default function MiPlataPage() {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <PageHeader title="Mi plata" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

const cents = (n: number) => Math.round(n * 100);

async function Contenido() {
  const [r, p] = await Promise.all([getResumen(), getProyeccion()]);
  const enMetas = r.metas.reduce((t, m) => t + cents(m.aportado), 0) / 100;
  const enAhorros = r.cuentas.reduce((t, c) => t + cents(c.saldo), 0) / 100;
  const entro = r.cuentas.reduce((t, c) => t + cents(c.entroEsteMes), 0) / 100;
  const total = (cents(r.ahorroActual) + cents(enMetas) + cents(enAhorros)) / 100;

  const partes = [
    { label: "Dinero libre", valor: r.ahorroActual, href: "/", color: "bg-accent" },
    { label: "Separado en metas", valor: enMetas, href: "/metas", color: "bg-accent/60" },
    { label: "Ahorros", valor: enAhorros, href: "/ahorros", color: "bg-accent/30" },
  ];

  const deudas = [r.debo > 0 && `Debes ${formatSoles(r.debo)}`, r.meDeben > 0 && `te deben ${formatSoles(r.meDeben)}`].filter(Boolean).join(", ");
  const secciones = [
    {
      // Con un solo ingreso, directo a su detalle.
      href: r.ingresos.length === 1 ? `/ingresos/${r.ingresos[0].id}` : "/ingresos",
      label: "Sueldo",
      icon: Banknote,
      detalle: r.ingresos.length === 0 ? "Agrega lo que ganas al mes" : r.sueldo.teDeben > 0 ? `Te deben ${formatSoles(r.sueldo.teDeben)}` : "Al día",
      aviso: r.sueldo.teDeben > 0,
    },
    {
      href: "/ahorros",
      label: "Ahorros",
      icon: PiggyBank,
      detalle:
        r.cuentas.length === 0
          ? "Plata que juntas aparte"
          : `${r.cuentas.length} ${r.cuentas.length === 1 ? "cuenta" : "cuentas"}${entro > 0 ? `, + ${formatSoles(entro)} este mes` : ""}`,
    },
    {
      href: "/deudas",
      label: "Deudas",
      icon: HandCoins,
      detalle: deudas ? deudas.charAt(0).toUpperCase() + deudas.slice(1) : "No tienes deudas pendientes",
    },
    {
      href: "/proyeccion",
      label: "Proyección",
      icon: ChartLine,
      detalle: `En ${nombreMes(p.hasta.mes).toLowerCase()} te ${p.restante >= 0 ? "sobrarían" : "faltarían"} ${formatSoles(Math.abs(p.restante))}`,
    },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-12">
      <section>
        <Cifra label="En total tienes">
          <Soles value={total} />
        </Cifra>
        <div className="mt-3 mb-1 flex h-4 gap-0.5 overflow-hidden rounded-md bg-surface-muted" aria-hidden>
          {partes.map((x) => x.valor > 0 && <div key={x.label} className={x.color} style={{ flexGrow: x.valor }} />)}
        </div>
        {partes.map((x) => (
          <Link key={x.label} href={x.href} className="flex min-h-11 items-center gap-3 text-[15px]">
            <span className={cx("size-2.5 rounded-[3px]", x.color)} aria-hidden />
            <span className="flex-1">{x.label}</span>
            <span className="font-medium">
              <Soles value={x.valor} />
            </span>
          </Link>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Administrar</h2>
        <Card flush className="divide-y divide-border">
          {secciones.map(({ href, label, icon: Icon, detalle, aviso }) => (
            <Link key={label} href={href} className="flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-surface-muted active:bg-surface-muted">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-muted">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px]">{label}</span>
                <span className={cx("block text-[13px] leading-4", aviso ? "text-warning" : "text-muted")}>{detalle}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
            </Link>
          ))}
        </Card>
      </section>
    </div>
  );
}
