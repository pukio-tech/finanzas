"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useCerrarHoja } from "./sheet";
import { Soles } from "./soles";
import { useFormAction } from "./use-form-action";
import { Alert, Button, Field, MoneyInput, cx } from "./ui";
import { parseMonto } from "@/lib/monto";
import type { FormState } from "@/lib/validacion";

// Cómo queda un saldo después de guardar: `base` más o menos el monto escrito.
export type Efecto = { label: string; base: number; signo: 1 | -1; minimo?: number };

// Formulario corto de monto + fecha + nota: aportes a metas y abonos a deudas.
// Va dentro de una hoja (Sheet): tiene atajos, muestra el efecto en tus saldos y cierra la hoja al guardar.
export function MovimientoForm({
  action,
  boton,
  hoy,
  montoSugerido,
  notaEjemplo = "De la gratificación",
  atajos = [],
  efectos = [],
  children,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  boton: string;
  hoy: string;
  montoSugerido?: number;
  notaEjemplo?: string;
  // Montos para no escribir a mano.
  atajos?: { label: string; valor: number }[];
  efectos?: Efecto[];
  // Campos extra antes del botón.
  children?: ReactNode;
}) {
  const { state, pending, formRef, onSubmit } = useFormAction(action);
  const [monto, setMonto] = useState("");
  const cerrar = useCerrarHoja();

  useEffect(() => {
    if (state.ok) cerrar?.();
  }, [state, cerrar]);

  const valor = parseMonto(monto);
  const conMonto = Number.isFinite(valor) && valor > 0;

  return (
    <form ref={formRef} onSubmit={onSubmit} onReset={() => setMonto("")} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        <label className="col-span-2 flex flex-col gap-1.5">
          <span className="text-sm font-medium text-muted">Monto</span>
          <MoneyInput
            name="monto"
            size="lg"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            required
            placeholder={montoSugerido ? montoSugerido.toFixed(2) : "0.00"}
          />
        </label>
        {atajos.length > 0 && (
          <div className="col-span-2 flex flex-wrap gap-2 pb-2">
            {atajos.map((a) => {
              const elegido = monto === a.valor.toFixed(2);
              return (
                <button
                  key={a.label}
                  type="button"
                  aria-pressed={elegido}
                  onClick={() => setMonto(a.valor.toFixed(2))}
                  className={cx(
                    "min-h-11 rounded-xl border px-3.5 text-sm font-medium active:scale-[0.97]",
                    elegido ? "border-accent bg-accent-soft text-accent" : "border-border",
                  )}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
        )}
        <Field label="Fecha" name="fecha" type="date" defaultValue={hoy} max={hoy} required className="min-w-0" />
        <Field label="Nota (opcional)" name="nota" maxLength={200} placeholder={notaEjemplo} className="min-w-0" />
      </div>
      {children}
      {conMonto && efectos.length > 0 && (
        <dl className="flex flex-col gap-1 rounded-[14px] bg-surface-muted px-4 py-3 text-sm" aria-live="polite">
          {efectos.map((e) => (
            <div key={e.label} className="flex justify-between gap-3">
              <dt className="text-muted">{e.label}</dt>
              <dd className="font-medium">
                <Soles value={Math.max(e.minimo ?? -Infinity, Math.round((e.base + e.signo * valor) * 100) / 100)} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" variant="primary" disabled={pending} className="min-h-13 text-base">
        {pending ? "Guardando…" : boton}
      </Button>
    </form>
  );
}
