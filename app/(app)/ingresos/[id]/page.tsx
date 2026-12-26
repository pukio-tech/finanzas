import { Soles } from "@/components/soles";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/confirm-button";
import { ActionBar, botonBarra } from "@/components/action-bar";
import { MenuAcciones, itemMenu } from "@/components/menu-acciones";
import { MesesSueldo } from "@/components/meses-sueldo";
import { Cifra, PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui";
import { getIngreso } from "@/lib/data";
import { formatFecha, formatSoles, nombreMes } from "@/lib/format";
import { eliminarCobro, eliminarIngreso } from "../actions";
import { MesIngresoFila } from "./mes-ingreso";

export const metadata: Metadata = { title: "Ingreso" };

export default function IngresoPage({ params }: PageProps<"/ingresos/[id]">) {
  return (
    <Suspense fallback={<div className="mt-12 h-96 animate-pulse rounded-2xl bg-surface-muted" />}>
      <Detalle params={params} />
    </Suspense>
  );
}

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ingreso = await getIngreso(id);
  const desde = ingreso.desde;

  // Totales de tu sueldo desde que empezó hasta el mes actual.
  const hastaHoy = ingreso.meses.filter((m) => m.vencido || m.actual);
  const ganado = hastaHoy.reduce((t, m) => t + Math.round(m.esperado * 100), 0) / 100;
  const porCobrar = Math.round((ingreso.porCobrarVencido + ingreso.porCobrarMesActual) * 100) / 100;
  const ultimoMes = hastaHoy.at(-1);

  const eliminar = {
    action: eliminarIngreso.bind(null, ingreso.id),
    titulo: "¿Eliminar el ingreso?",
    message: `Se borra "${ingreso.nombre}" con todos sus cobros. Tu dinero libre no cambia. No se puede deshacer.`,
  };
  // Los últimos 5 meses hasta hoy y el siguiente.
  const actual = ingreso.meses.findIndex((m) => m.actual);
  const tira = actual < 0 ? ingreso.meses.slice(-6) : ingreso.meses.slice(Math.max(0, actual - 4), actual + 2);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <PageHeader
        title={ingreso.nombre}
        back={{ href: "/ingresos", label: "Ingresos" }}
        mobileBack={ingreso.esUnico ? { href: "/mas", label: "Mi plata" } : undefined}
        mobileAction={
          <MenuAcciones titulo={ingreso.nombre} editar={`/ingresos/${ingreso.id}/editar`}>
            <Link href="/ingresos/nuevo" className={itemMenu}>
              <Plus className="size-4.5 text-muted" aria-hidden />
              Agregar otro ingreso
            </Link>
            <ConfirmButton {...eliminar} className={`${itemMenu} text-danger`}>
              <Trash2 className="size-4.5" aria-hidden />
              Eliminar ingreso
            </ConfirmButton>
          </MenuAcciones>
        }
        subtitle={`${formatSoles(ingreso.montoMensual)} al mes desde ${nombreMes(desde.getUTCMonth() + 1).toLowerCase()} ${desde.getUTCFullYear()}`}
        barra={
      <ActionBar>
        <Link href={`/ingresos/${ingreso.id}/cobro`} className={botonBarra.primary}>
          Registrar cobro
        </Link>
      </ActionBar>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-4">
            <div>
              <Cifra label="Te falta cobrar">
                {porCobrar > 0 ? <Soles value={porCobrar} /> : <span className="text-success">Al día</span>}
              </Cifra>
              {ingreso.porCobrarVencido > 0 ? (
                <p className="text-sm text-warning">
                  {formatSoles(ingreso.porCobrarVencido)} atrasado
                  {ingreso.porCobrarMesActual > 0 && ` y ${formatSoles(ingreso.porCobrarMesActual)} de este mes`}
                </p>
              ) : (
                <p className="text-sm text-muted">{formatSoles(ingreso.montoMensual)} al mes</p>
              )}
            </div>
            {tira.length > 0 && <MesesSueldo meses={tira} />}
          </div>

          <Card flush className="divide-y divide-border text-sm">
            <div className="flex items-baseline justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">Total de tu sueldo</p>
                <p className="text-xs text-muted">
                  De {nombreMes(desde.getUTCMonth() + 1).toLowerCase()} {desde.getUTCFullYear()}
                  {ultimoMes && ` a ${nombreMes(ultimoMes.mes).toLowerCase()} ${ultimoMes.anio}`}, sin gastar nada
                </p>
              </div>
              <span className="text-lg font-medium"><Soles value={ganado} /></span>
            </div>
            <div className="flex justify-between gap-3 px-4 py-2.5">
              <span className="text-muted">Ya cobraste</span>
              <span className="font-medium text-success"><Soles value={ingreso.totalRecibido} /></span>
            </div>
            <div className="flex justify-between gap-3 px-4 py-2.5">
              <span className="text-muted">Falta cobrar (incluye este mes)</span>
              <span className="font-medium"><Soles value={porCobrar} /></span>
            </div>
          </Card>

          {ingreso.saldoAFavor > 0 && (
            <p className="-mt-2 px-1 text-xs text-success">Cobraste {formatSoles(ingreso.saldoAFavor)} por adelantado.</p>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="text-base font-medium">Cobros</h2>
            <Card flush className="divide-y divide-border">
              {ingreso.cobros.length === 0 && <p className="p-4 text-sm text-muted">Aún no registras cobros</p>}
              {ingreso.cobros.map((c) => (
                <div key={c.id} className="flex items-center gap-3 py-2.5 pr-2 pl-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{formatFecha(c.fecha)}</p>
                    {c.nota && <p className="truncate text-xs text-muted">{c.nota}</p>}
                  </div>
                  <span className="shrink-0 font-medium"><Soles value={c.monto} /></span>
                  <ConfirmButton
                    action={eliminarCobro.bind(null, ingreso.id, c.id)}
                    titulo="¿Eliminar el cobro?"
                    message={`Se quitan ${formatSoles(c.monto)} de tu dinero libre y vuelven a quedar por cobrar.`}
                    label="Eliminar cobro"
                    className="flex size-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-surface-muted hover:text-danger"
                  >
                    <Trash2 className="size-[18px]" aria-hidden />
                  </ConfirmButton>
                </div>
              ))}
              {ingreso.cobros.length > 0 && (
                <div className="flex justify-between px-4 py-2.5 text-sm">
                  <span className="text-muted">Total cobrado</span>
                  <span className="font-medium"><Soles value={ingreso.totalRecibido} /></span>
                </div>
              )}
            </Card>
          </section>
        </div>
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-medium">Mes a mes</h2>
            <p className="-mt-2 text-xs text-muted">
              Toca un mes para cambiar el monto. Cada cobro se descuenta del mes más antiguo que falta
            </p>
            <div className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border">
              {[...ingreso.meses].reverse().map((m) => (
                <MesIngresoFila key={`${m.anio}-${m.mes}`} ingresoId={ingreso.id} mes={m} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
