import { Soles } from "@/components/soles";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { CircleCheck, Receipt, RotateCcw, Trash2, X } from "lucide-react";
import { ActionBar, botonBarra } from "@/components/action-bar";
import { MenuAcciones, itemMenu } from "@/components/menu-acciones";
import { Sheet } from "@/components/sheet";
import { ConfirmButton } from "@/components/confirm-button";
import { MovimientoForm } from "@/components/movimiento-form";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui";
import { getMeta } from "@/lib/data";
import { hoyISO, mesesHasta } from "@/lib/fechas";
import { formatFecha, formatSoles } from "@/lib/format";
import { agregarAporte, cambiarEstadoMeta, eliminarAporte, eliminarMeta } from "../actions";

export const metadata: Metadata = { title: "Meta" };

export default function MetaPage({ params }: PageProps<"/metas/[id]">) {
  return (
    <Suspense fallback={<div className="mt-12 h-96 animate-pulse rounded-2xl bg-surface-muted" />}>
      <Detalle params={params} />
    </Suspense>
  );
}

const ESTADO = { ACTIVA: "Activa", COMPLETADA: "Cumplida", CANCELADA: "Cancelada" } as const;

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = await getMeta(id);
  const pct = meta.objetivo > 0 ? (meta.aportado / meta.objetivo) * 100 : 0;
  const activa = meta.estado === "ACTIVA";
  const porMes = activa && meta.fechaObjetivo && meta.falta > 0 ? meta.falta / mesesHasta(meta.fechaObjetivo) : null;
  const cumplir = {
    action: cambiarEstadoMeta.bind(null, meta.id, "COMPLETADA"),
    message: `¿Marcar "${meta.nombre}" como cumplida?`,
    confirmar: "Sí, cumplida",
    tono: "accent" as const,
  };
  const cancelar = {
    action: cambiarEstadoMeta.bind(null, meta.id, "CANCELADA"),
    message: `"${meta.nombre}" pasará a canceladas. Lo que separaste se queda en la meta; si quieres recuperarlo, elimina la meta.`,
    titulo: "¿Cancelar la meta?",
    confirmar: "Sí, cancelar",
    tono: "accent" as const,
  };
  const reactivar = {
    action: cambiarEstadoMeta.bind(null, meta.id, "ACTIVA"),
    message: `"${meta.nombre}" volverá a tus metas activas.`,
    titulo: "¿Reactivar la meta?",
    confirmar: "Reactivar",
    tono: "accent" as const,
  };
  const eliminar = {
    action: eliminarMeta.bind(null, meta.id),
    message: `Se borra "${meta.nombre}" y sus aportes.${meta.aportes.some((a) => !a.pago) ? " Lo que separaste a mano vuelve a tu dinero libre." : ""} Los pagos vinculados se conservan.`,
    titulo: "¿Eliminar la meta?",
  };
  const cuota = porMes ? Math.ceil(porMes * 100) / 100 : undefined;

  return (
    <div className="flex flex-col gap-5 pb-6">
      <PageHeader
        title={meta.nombre}
        back={{ href: "/metas", label: "Metas" }}
        subtitle={activa ? undefined : ESTADO[meta.estado]}
        mobileAction={
          <MenuAcciones titulo={meta.nombre} editar={`/metas/${meta.id}/editar`}>
            {activa ? (
              <>
                <ConfirmButton {...cumplir} titulo="Marcar como cumplida" className={itemMenu}>
                  <CircleCheck className="size-4.5 text-muted" aria-hidden />
                  Marcar como cumplida
                </ConfirmButton>
                <ConfirmButton {...cancelar} className={itemMenu}>
                  <X className="size-4.5 text-muted" aria-hidden />
                  Cancelar meta
                </ConfirmButton>
              </>
            ) : (
              <ConfirmButton {...reactivar} className={itemMenu}>
                <RotateCcw className="size-4.5 text-muted" aria-hidden />
                Reactivar meta
              </ConfirmButton>
            )}
            <ConfirmButton {...eliminar} className={`${itemMenu} text-danger`}>
              <Trash2 className="size-4.5" aria-hidden />
              Eliminar meta
            </ConfirmButton>
          </MenuAcciones>
        }
        barra={activa && (
        <ActionBar>
          <Sheet titulo={`Separar para ${meta.nombre}`} boton="Separar dinero" className={botonBarra.primary} abrir="separar">
            <MovimientoForm
              action={agregarAporte.bind(null, meta.id)}
              boton="Separar dinero"
              hoy={hoyISO()}
              montoSugerido={cuota}
              atajos={[
                ...(cuota !== undefined && cuota < meta.falta ? [{ label: `La cuota, ${formatSoles(cuota)}`, valor: cuota }] : []),
                ...(meta.falta > 0 ? [{ label: `Todo, ${formatSoles(meta.falta)}`, valor: meta.falta }] : []),
              ]}
              efectos={[
                { label: "Te faltaría", base: meta.falta, signo: -1, minimo: 0 },
                { label: "Tu dinero libre quedaría en", base: meta.libre, signo: -1 },
              ]}
            />
          </Sheet>
        </ActionBar>
      )}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-5">
            <Anillo pct={pct}>
              <span className="text-sm text-muted">{activa ? `Llevas ${Math.floor(pct)}%` : ESTADO[meta.estado]}</span>
              <span className="text-[26px] leading-8 font-medium tracking-tight"><Soles value={meta.aportado} /></span>
              <span className="text-sm text-muted">de <Soles value={meta.objetivo} /></span>
            </Anillo>
            <Card flush className="overflow-hidden">
              <div className="grid grid-cols-2 gap-4 p-4">
                <div>
                  <p className="text-sm text-muted">Te falta</p>
                  <p className="text-lg font-medium"><Soles value={meta.falta} /></p>
                </div>
                <div>
                  <p className="text-sm text-muted">Para el</p>
                  <p className="text-lg font-medium">{meta.fechaObjetivo ? formatFecha(meta.fechaObjetivo) : "Sin fecha"}</p>
                </div>
              </div>
              {cuota !== undefined && (
                <p className="bg-accent-soft px-4 py-3 text-sm text-accent">
                  Separa <span className="font-medium">{formatSoles(cuota)} al mes</span> y llegas a tiempo
                </p>
              )}
            </Card>
            {meta.notas && <p className="text-sm text-muted">{meta.notas}</p>}
          </div>

          {activa && meta.falta === 0 && (
            <ConfirmButton
              {...cumplir}
              titulo="¿Ya lo compraste?"
              className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] bg-success-soft font-medium text-success"
            >
              <CircleCheck className="size-4.5" aria-hidden />
              Ya lo compré / pagué
            </ConfirmButton>
          )}

        </div>
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-medium">Aportes</h2>
            <Card flush className="divide-y divide-border">
              {meta.aportes.length === 0 && (
                <p className="p-4 text-sm text-muted">
                  Aún no hay aportes. También suman los pagos que vinculas a esta meta.
                </p>
              )}
              {meta.aportes.map((a) => (
                <div key={a.id} className="flex items-center gap-3 py-2.5 pr-2 pl-4">
                  <div className="min-w-0 flex-1">
                    {a.pago ? (
                      <Link href={`/pagos/${a.pago.id}`} className="flex items-center gap-1.5 truncate font-medium text-accent">
                        <Receipt className="size-4 shrink-0" aria-hidden />
                        {a.pago.descripcion}
                      </Link>
                    ) : (
                      <p className="truncate font-medium">{a.nota ?? "Aporte"}</p>
                    )}
                    <p className="text-xs text-muted">{formatFecha(a.fecha)}</p>
                  </div>
                  <span className="shrink-0 font-medium"><Soles value={a.monto} /></span>
                  {a.pago ? (
                    <span className="size-11 shrink-0" />
                  ) : (
                    <ConfirmButton
                      action={eliminarAporte.bind(null, meta.id, a.id)}
                      titulo="¿Quitar el aporte?"
                      message={`${formatSoles(a.monto)} vuelven a tu dinero libre.`}
                      label="Eliminar aporte"
                      className="flex size-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-surface-muted hover:text-danger"
                    >
                      <Trash2 className="size-[18px]" aria-hidden />
                    </ConfirmButton>
                  )}
                </div>
              ))}
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}

const RADIO = 88;
const VUELTA = 2 * Math.PI * RADIO;

// Avance de la meta como anillo, con las cifras al centro.
function Anillo({ pct, children }: { pct: number; children: ReactNode }) {
  const lleno = Math.max(0, Math.min(100, pct)) / 100;
  return (
    <div className="relative mx-auto size-49">
      <svg viewBox="0 0 196 196" className="size-full -rotate-90" aria-hidden>
        <circle cx="98" cy="98" r={RADIO} fill="none" strokeWidth="12" className="stroke-surface-muted" />
        {lleno > 0 && (
          <circle
            cx="98"
            cy="98"
            r={RADIO}
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${VUELTA * lleno} ${VUELTA}`}
            className="stroke-accent"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
