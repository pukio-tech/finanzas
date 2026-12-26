import { Soles } from "@/components/soles";
import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Paperclip } from "lucide-react";
import { CategoriaIcono } from "@/components/categoria-icono";
import { Cifra } from "@/components/page-header";
import { Card, cx } from "@/components/ui";
import { getPagos } from "@/lib/data";
import { fechaDesdeISO, hoyISO, isoDesdeFecha, mesActual, sumarMeses, type MesAnio } from "@/lib/fechas";
import { METODOS } from "@/lib/metodos";
import { formatFecha, nombreMes } from "@/lib/format";

export const metadata: Metadata = { title: "Pagos realizados" };

export default function PagosPage({ searchParams }: PageProps<"/pagos">) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <Suspense fallback={<ListaSkeleton />}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function leerMes(valor: unknown): MesAnio {
  const match = typeof valor === "string" && /^(\d{4})-(0[1-9]|1[0-2])$/.exec(valor);
  return match ? { anio: Number(match[1]), mes: Number(match[2]) } : mesActual();
}

const claveMes = ({ anio, mes }: MesAnio) => `${anio}-${String(mes).padStart(2, "0")}`;

async function Lista({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  // mesActual() lee la fecha de hoy: debe calcularse en cada petición.
  await io();
  const mes = leerMes(sp.mes);
  const categoriaId = typeof sp.cat === "string" ? sp.cat : undefined;
  const { pagos, categorias, total } = await getPagos({ ...mes, categoriaId });

  const href = (m: MesAnio, cat?: string) => {
    const params = new URLSearchParams({ mes: claveMes(m) });
    if (cat) params.set("cat", cat);
    return `/pagos?${params}`;
  };
  const esMesActual = claveMes(mes) === claveMes(mesActual());

  // Agrupa por día para leer el historial más fácil en el celular.
  const porDia = new Map<string, typeof pagos>();
  for (const p of pagos) {
    const dia = formatFecha(p.fecha);
    porDia.set(dia, [...(porDia.get(dia) ?? []), p]);
  }

  const elegida = categorias.find((c) => c.id === categoriaId);
  // Solo salen las categorías con gastos del mes, de mayor a menor.
  const conGasto = categorias
    .filter((c) => c.gastado > 0 || c.id === categoriaId)
    .sort((a, b) => b.gastado - a.gastado);

  return (
    <>
      <div className="flex flex-col gap-3 md:gap-5">
        <header className="flex min-h-11 items-center justify-between gap-2 pt-2 md:pt-1">
          <h1 className="text-[28px] leading-9 font-medium tracking-tight">Pagos</h1>
          <div className="-mr-3 flex items-center">
            <Link href={href(sumarMeses(mes, -1), categoriaId)} aria-label="Mes anterior" className="flex size-11 items-center justify-center">
              <ChevronLeft className="size-6" aria-hidden />
            </Link>
            <span className="text-[15px] font-medium">
              {nombreMes(mes.mes)}
              {mes.anio !== mesActual().anio && ` ${mes.anio}`}
            </span>
            <Link
              href={href(sumarMeses(mes, 1), categoriaId)}
              aria-label="Mes siguiente"
              aria-disabled={esMesActual}
              className={cx("flex size-11 items-center justify-center", esMesActual && "pointer-events-none opacity-30")}
            >
              <ChevronRight className="size-6" aria-hidden />
            </Link>
          </div>
        </header>
        <Cifra label={elegida ? `Gastaste en ${elegida.nombre.toLowerCase()}` : esMesActual ? "Gastaste este mes" : `Gastaste en ${nombreMes(mes.mes).toLowerCase()}`}>
          <Soles value={total} />
        </Cifra>
        {conGasto.length > 0 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            <Link href={href(mes)} replace scroll={false} aria-current={!categoriaId ? "true" : undefined} className={chip(!categoriaId)}>
              Todo
            </Link>
            {conGasto.map((c) => (
              <Link key={c.id} href={href(mes, c.id)} replace scroll={false} aria-current={categoriaId === c.id ? "true" : undefined} className={chip(categoriaId === c.id)}>
                {c.nombre} <Soles value={c.gastado} />
              </Link>
            ))}
          </div>
        )}
      </div>

      {pagos.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="font-medium">No hay pagos en este mes</p>
          <p className="mt-1 text-sm text-muted">Usa el botón + para registrar uno</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4 lg:block lg:columns-2 lg:gap-10">
          {[...porDia].map(([dia, items]) => (
            <section key={dia} className="flex flex-col lg:mb-5 lg:break-inside-avoid">
              <h2 className="text-sm text-muted">{diaCorto(items[0].fecha)}</h2>
              <Card flush className="divide-y divide-border rounded-none border-x-0 border-t-0 bg-transparent">
                {items.map((p) => (
                  <Link key={p.id} href={`/pagos/${p.id}`} className="flex min-h-16 items-center gap-3 py-2.5 hover:bg-surface-muted active:bg-surface-muted md:-mx-3 md:px-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-surface-muted text-muted">
                      <CategoriaIcono nombre={p.categoria?.icono} className="size-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{p.descripcion}</p>
                      <p className="truncate text-[13px] leading-4 text-muted">
                        {[p.categoria?.nombre ?? "Sin categoría", p.vinculo ?? METODOS[p.metodo]].join(", ")}
                      </p>
                    </div>
                    {p.tieneVoucher && <Paperclip className="size-4 shrink-0 text-muted" aria-label="Con voucher" />}
                    <span className="shrink-0 font-medium"><Soles value={p.monto} /></span>
                  </Link>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

const chip = (activo: boolean) =>
  cx(
    "flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium",
    activo ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface",
  );

// "Hoy", "Ayer" o "Jueves 24".
function diaCorto(fecha: Date) {
  const iso = isoDesdeFecha(fecha);
  const hoy = hoyISO();
  if (iso === hoy) return "Hoy";
  if (iso === isoDesdeFecha(new Date(fechaDesdeISO(hoy).getTime() - 24 * 60 * 60 * 1000))) return "Ayer";
  const dia = fecha.toLocaleDateString("es-PE", { weekday: "long", timeZone: "UTC" });
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${fecha.getUTCDate()}`;
}

function ListaSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-busy="true" aria-label="Cargando pagos">
      <div className="h-16 rounded-2xl bg-surface-muted" />
      <div className="h-10 rounded-full bg-surface-muted" />
      <div className="h-48 rounded-2xl bg-surface-muted" />
    </div>
  );
}
