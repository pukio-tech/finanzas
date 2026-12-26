import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { CategoriaIcono } from "@/components/categoria-icono";
import { MesesSueldo } from "@/components/meses-sueldo";
import { Soles } from "@/components/soles";
import { Card, ProgressBar, cx } from "@/components/ui";
import { getConfigInicio, getProyeccion, getResumen } from "@/lib/data";
import { mesActual } from "@/lib/fechas";
import { formatFecha, formatFechaCorta, formatSoles, nombreMes } from "@/lib/format";
import type { Tarjeta } from "@/lib/inicio";

export default function InicioPage() {
  return (
    <Suspense fallback={<ResumenSkeleton />}>
      <Resumen />
    </Suspense>
  );
}

// Arriba tu dinero, luego lo pendiente y después las demás tarjetas en el orden elegido.
// "Ahorros" va como cifra de la cabecera y "Deudas" como avisos de "Por atender".
async function Resumen() {
  const config = await getConfigInicio();
  const elegidas = config.orden.filter((t) => !config.ocultas.includes(t));
  const [r, p] = await Promise.all([
    getResumen({ pagos: config.pagosCantidad }),
    // La proyección solo se calcula si su tarjeta está visible.
    elegidas.includes("proyeccion") ? getProyeccion() : null,
  ]);
  // "Ahorros" solo sale si tienes alguna cuenta.
  const visibles = elegidas.filter((t) => t !== "ahorros" || r.cuentas.length > 0);
  const totalAhorros = r.cuentas.reduce((t, c) => t + Math.round(c.saldo * 100), 0) / 100;
  const hoy = mesActual();
  const metas = config.metasCantidad > 0 ? r.metas.slice(0, config.metasCantidad) : r.metas;
  const separado = Math.round(r.metas.reduce((s, m) => s + m.aportado, 0) * 100) / 100;
  const ve = (t: Tarjeta) => visibles.includes(t);
  const conCabecera = ve("dinero");
  const cifras = [
    ...(separado > 0 ? [{ label: "Separado en metas", valor: separado, href: "/metas" }] : []),
    ...(ve("ahorros") ? [{ label: "En tus ahorros", valor: totalAhorros, href: "/ahorros" }] : []),
  ];
  const cobros = ve("sueldo") ? r.ingresos.filter((i) => i.porCobrarVencido > 0) : [];
  const deudas = ve("deudas") ? r.deudasPorAtender : [];

  const secciones: Partial<Record<Tarjeta, () => ReactNode>> = {
    sueldo: () => (
      <SeccionInicio titulo="Tu sueldo" href="/ingresos" enlace="Ver">
        <Card>
          {r.ingresos.length === 0 ? (
            <Link href="/ingresos/nuevo" className="text-sm text-accent">
              Agrega tu sueldo para ver cuánto te deben y tu próximo pago
            </Link>
          ) : config.sueldoMeses && r.sueldo.meses.length > 0 ? (
            <MesesSueldo meses={r.sueldo.meses} />
          ) : (
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-muted">
                {r.sueldo.proximo ? `Próximo pago, ${nombreMes(r.sueldo.proximo.mes).toLowerCase()}` : "Próximo pago"}
              </span>
              <span className="font-medium">{r.sueldo.proximo ? <Soles value={r.sueldo.proximo.monto} /> : "—"}</span>
            </p>
          )}
        </Card>
      </SeccionInicio>
    ),
    metas: () => (
      <SeccionInicio titulo="Metas" href="/metas" enlace="Ver todas">
        <Card flush className="divide-y divide-border">
          {metas.length === 0 && (
            <Link href="/metas/nueva" className="block p-4 text-sm text-accent">
              Agrega lo que quieres comprar o pagar
            </Link>
          )}
          {metas.map((m) => {
            const falta = Math.max(0, Math.round((m.objetivo - m.aportado) * 100) / 100);
            return (
              <Link key={m.id} href={`/metas/${m.id}`} className="flex flex-col gap-2 px-4 py-3 active:bg-surface-muted">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15px]">{m.nombre}</span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {falta > 0 ? <>faltan <Soles value={falta} /></> : <span className="text-success">Completa</span>}
                  </span>
                </span>
                <ProgressBar value={m.objetivo > 0 ? (m.aportado / m.objetivo) * 100 : 0} />
              </Link>
            );
          })}
        </Card>
      </SeccionInicio>
    ),
    proyeccion: () =>
      p && (
        <SeccionInicio titulo="Proyección" href="/proyeccion" enlace="Ver">
          <Card>
            <div>
              <p className="text-sm text-muted">
                A {nombreMes(p.hasta.mes).toLowerCase()} {p.hasta.anio} te {p.restante >= 0 ? "sobrarían" : "faltarían"}
              </p>
              <p className={cx("text-2xl font-medium tracking-tight", p.restante >= 0 ? "text-success" : "text-danger")}>
                <Soles value={Math.abs(p.restante)} />
              </p>
            </div>
          </Card>
        </SeccionInicio>
      ),
    pagos: () => (
      <SeccionInicio titulo="Últimos pagos" href="/pagos" enlace="Ver todos">
        <Card flush className="divide-y divide-border">
          {r.ultimosPagos.length === 0 && (
            <p className="p-4 text-sm text-muted">Aún no registras pagos</p>
          )}
          {r.ultimosPagos.map((pago) => (
            <Link
              key={pago.id}
              href={`/pagos/${pago.id}`}
              className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-surface-muted"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-surface-muted text-muted">
                <CategoriaIcono nombre={pago.icono} className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate">{pago.descripcion}</p>
                <p className="text-xs text-muted">
                  {formatFecha(pago.fecha)}
                  {pago.categoria && ` · ${pago.categoria}`}
                </p>
              </div>
              <span className="shrink-0 font-medium">
                <Soles value={pago.monto} />
              </span>
            </Link>
          ))}
        </Card>
      </SeccionInicio>
    ),
  };
  const enCabecera: Tarjeta[] = conCabecera ? ["dinero", "ahorros", "deudas"] : ["dinero", "deudas"];

  return (
    <div className="flex flex-col gap-5 pb-6 lg:gap-8">
      <header
        className={cx(
          conCabecera &&
            "-mx-4 -mt-[max(1rem,env(safe-area-inset-top))] flex flex-col gap-4 bg-hero px-4 pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))] pb-5 text-white md:mx-0 md:mt-0 md:gap-6 md:rounded-3xl md:p-8",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className={cx("font-medium", !conCabecera && "text-[28px] tracking-tight")}>
            {nombreMes(hoy.mes)} {hoy.anio}
          </h1>
          <Link
            href="/perfil"
            aria-label="Tu perfil"
            className={cx(
              "flex size-11 items-center justify-center rounded-full font-medium md:hidden",
              conCabecera ? "bg-hero-line" : "bg-accent-soft text-accent",
            )}
          >
            {r.user.nombre.trim().charAt(0).toUpperCase()}
          </Link>
          <Link
            href="/personalizar"
            className={cx(
              "flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium max-md:hidden",
              conCabecera ? "bg-hero-line" : "border border-border bg-surface",
            )}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Personalizar
          </Link>
        </div>
        {conCabecera && (
          <>
            <div>
              <p className="text-sm text-hero-muted">Dinero libre</p>
              <p className="text-[44px] leading-13 md:text-[56px] md:leading-16 font-medium tracking-tighter">
                <Soles value={r.ahorroActual} tono="hero" />
              </p>
            </div>
            {cifras.length > 0 && (
              <div className="flex border-t border-hero-line pt-3 md:max-w-xl md:pt-5">
                {cifras.map((c, i) => (
                  <Link key={c.href} href={c.href} className={cx("min-w-0 flex-1", i > 0 && "border-l border-hero-line pl-4")}>
                    <span className="block text-[13px] leading-5 text-hero-muted">{c.label}</span>
                    <span className="text-[17px] font-medium md:text-2xl">
                      <Soles value={c.valor} tono="hero" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </header>

      {/* En escritorio, dos columnas que se llenan en el orden elegido. */}
      <div className="flex flex-col gap-5 empty:hidden lg:block lg:columns-2 lg:gap-8 lg:*:mb-8 lg:*:break-inside-avoid">
      {cobros.length + deudas.length > 0 && (
        <SeccionInicio titulo="Por atender">
          <Card flush className="divide-y divide-border">
            {cobros.map((i) => (
              <Pendiente
                key={i.id}
                titulo={i.mesesVencidos.length === 1 ? `${i.nombre}, ${nombreMes(i.mesesVencidos[0]).toLowerCase()}` : `${i.nombre}, ${i.mesesVencidos.length} meses`}
                detalle={`Te deben ${formatSoles(i.porCobrarVencido)}`}
                tono="text-warning"
                href={`/ingresos/${i.id}/cobro`}
                accion="Cobrar"
              />
            ))}
            {deudas.map((d) => (
              <Pendiente
                key={d.id}
                titulo={d.contraparte}
                detalle={`${d.tipo === "DEBO" ? "Debes" : "Te debe"} ${formatSoles(d.pendiente)}, ${d.vencida ? "venció" : "vence"} el ${formatFechaCorta(d.fechaLimite)}`}
                tono={d.vencida ? (d.tipo === "DEBO" ? "text-danger" : "text-warning") : "text-muted"}
                href={`/deudas/${d.id}?abrir=abono`}
                accion={d.tipo === "DEBO" ? "Pagar" : "Cobrar"}
              />
            ))}
          </Card>
        </SeccionInicio>
      )}

      {visibles
        .filter((t) => !enCabecera.includes(t))
        .map((t) => (
          <div key={t}>{secciones[t]?.()}</div>
        ))}
      </div>

      {visibles.length === 0 && (
        <Card className="py-10 text-center">
          <p className="font-medium">Ocultaste todas las tarjetas</p>
          <Link href="/personalizar" className="mt-1 inline-block text-sm text-accent">
            Elegir qué mostrar
          </Link>
        </Card>
      )}
    </div>
  );
}

function SeccionInicio({ titulo, href, enlace, children }: { titulo: string; href?: string; enlace?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">{titulo}</h2>
        {href && (
          <Link href={href} className="-my-3 py-3 pl-4 text-sm font-medium text-accent">
            {enlace}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Pendiente({ titulo, detalle, tono, href, accion }: { titulo: string; detalle: string; tono: string; href: string; accion: string }) {
  return (
    <div className="flex items-center gap-3 py-2.5 pr-3 pl-4">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px]">{titulo}</p>
        <p className={cx("text-[13px] leading-4", tono)}>{detalle}</p>
      </div>
      <Link
        href={href}
        aria-label={`${accion}: ${titulo}`}
        className="flex min-h-11 shrink-0 items-center rounded-xl bg-accent-soft px-4 text-sm font-medium text-accent active:scale-[0.97]"
      >
        {accion}
      </Link>
    </div>
  );
}

function ResumenSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5 pt-2" aria-busy="true" aria-label="Cargando resumen">
      <div className="h-4 w-24 rounded bg-surface-muted" />
      <div className="h-10 w-48 rounded bg-surface-muted" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="h-20 rounded-2xl bg-surface-muted" />
        <div className="h-20 rounded-2xl bg-surface-muted" />
        <div className="col-span-2 h-20 rounded-2xl bg-surface-muted sm:col-span-1" />
      </div>
      <div className="h-40 rounded-2xl bg-surface-muted" />
    </div>
  );
}
