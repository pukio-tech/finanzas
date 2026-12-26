"use client";

import { useEffect } from "react";
import { useCerrarHoja } from "@/components/sheet";
import { useFormAction } from "@/components/use-form-action";
import { Alert, Button, Card, MoneyInput } from "@/components/ui";
import { guardarPlan } from "./actions";

export function PlanForm({ ahorroActual, gastoMensual }: { ahorroActual: number; gastoMensual: number }) {
  const { state, pending, onSubmit } = useFormAction(guardarPlan);
  const cerrar = useCerrarHoja();

  useEffect(() => {
    if (state.ok) cerrar?.();
  }, [state, cerrar]);

  const formulario = (
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {!cerrar && <p className="font-medium">Tu dinero</p>}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-muted">Dinero libre</span>
            <MoneyInput name="ahorroActual" defaultValue={ahorroActual.toFixed(2)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-muted">Gastos fijos al mes</span>
            <MoneyInput name="gastoMensual" defaultValue={gastoMensual.toFixed(2)} />
          </label>
        </div>
        <p className="text-xs text-muted">
          El dinero libre se actualiza solo: sube con tus cobros y baja con tus pagos y con lo que separas para metas. Corrígelo aquí solo si no cuadra con lo que tienes.
        </p>
        {state.error && <Alert>{state.error}</Alert>}
        {state.ok && !pending && <Alert tone="success">Guardado</Alert>}
        <Button type="submit" variant={cerrar ? "primary" : "secondary"} disabled={pending} className={cerrar ? "min-h-13 text-base" : undefined}>
          {pending ? "Guardando…" : "Guardar"}
        </Button>
      </form>
  );
  return cerrar ? formulario : <Card>{formulario}</Card>;
}
