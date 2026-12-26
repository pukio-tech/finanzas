"use client";

import { startTransition, useActionState, useState, type CSSProperties, type FormEvent } from "react";
import { BarraGuardar } from "@/components/action-bar";
import { CategoriaIcono } from "@/components/categoria-icono";
import { Alert, Button, Field, MoneyInput, cx } from "@/components/ui";
import { VoucherInput, type VoucherValue } from "@/components/voucher-input";
import { formatSoles } from "@/lib/format";
import { METODOS } from "@/lib/metodos";
import type { FormState } from "@/lib/validacion";

const fila =
  "flex min-h-13 items-center justify-between gap-3 rounded-[14px] border border-border bg-surface px-4";
const controlFila = "min-h-11 min-w-0 bg-transparent text-right text-muted outline-none focus:text-foreground";

type Opciones = {
  categorias: { id: string; nombre: string; icono: string | null }[];
  metas: { id: string; nombre: string; falta: number }[];
  deudas: { id: string; nombre: string; falta: number }[];
};

export type PagoInicial = {
  monto: string;
  descripcion: string;
  fecha: string;
  metodo: string;
  categoriaId: string;
  vinculo: string;
  voucher: { url: string; tipo: string | null } | null;
};

export function PagoForm({
  action,
  opciones,
  inicial,
  modo,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  opciones: Opciones;
  inicial: PagoInicial;
  modo: "crear" | "editar";
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const [categoriaId, setCategoriaId] = useState(inicial.categoriaId);
  const [metodo, setMetodo] = useState(inicial.metodo);
  const [vinculo, setVinculo] = useState(inicial.vinculo);
  const [monto, setMonto] = useState(inicial.monto);
  const [voucher, setVoucher] = useState<VoucherValue>({ file: null, quitar: false });

  // Se envía con onSubmit (no con action) para que React no vacíe el formulario al volver
  // con un error: así se conservan lo escrito, la meta elegida y el voucher.
  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (voucher.file) formData.set("voucher", voucher.file);
    if (voucher.quitar) formData.set("quitarVoucher", "1");
    startTransition(() => formAction(formData));
  };

  return (
    <form onSubmit={enviar} className="flex max-w-2xl flex-col gap-4 md:gap-6">
        <div className="flex flex-col text-center">
          <label htmlFor="monto" className="text-sm font-medium text-muted">
            Monto
          </label>
          <MoneyInput
            id="monto"
            name="monto"
            size="lg"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            className="justify-center border-0! bg-transparent! focus-within:ring-0!"
            inputClassName="w-(--ancho)! text-5xl! tracking-tight"
            style={{ "--ancho": `${Math.max(4, monto.length)}ch` } as CSSProperties}
            autoFocus={modo === "crear"}
            required
          />
        </div>

        <Field
          label="¿Qué pagaste?"
          name="descripcion"
          placeholder="Pensión de octubre"
          defaultValue={inicial.descripcion}
          maxLength={120}
          required
        />

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-muted">Categoría</legend>
          <input type="hidden" name="categoriaId" value={categoriaId} />
          <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
            {opciones.categorias.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={categoriaId === c.id}
                onClick={() => setCategoriaId(categoriaId === c.id ? "" : c.id)}
                className={cx(
                  "flex min-h-17 min-w-0 flex-col items-center justify-center gap-1.5 rounded-[14px] border px-1 text-[13px] font-medium transition-[color,background-color,border-color,transform] active:scale-[0.97]",
                  categoriaId === c.id ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface",
                )}
              >
                <CategoriaIcono nombre={c.icono} className="size-5 shrink-0" />
                <span className="max-w-full truncate">{c.nombre}</span>
              </button>
            ))}
          </div>
        </fieldset>

          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium text-muted">Método</legend>
            <input type="hidden" name="metodo" value={metodo} />
            <div className="flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none] md:flex-wrap">
              {Object.entries(METODOS).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={metodo === value}
                  onClick={() => setMetodo(value)}
                  className={cx(
                    "min-h-11 shrink-0 rounded-xl border px-3.5 text-sm font-medium transition-[color,background-color,border-color,transform] active:scale-[0.97]",
                    metodo === value ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className={fila}>
            <span className="shrink-0 text-[15px]">Fecha</span>
            <input
              name="fecha"
              type="date"
              defaultValue={inicial.fecha}
              required
              className={controlFila}
            />
          </label>

          <label className={fila}>
            <span className="shrink-0 text-[15px]">Meta o deuda</span>
            <select
              name="vinculo"
              value={vinculo}
              onChange={(e) => setVinculo(e.target.value)}
              className={controlFila}
            >
              <option value="">No, es un gasto suelto</option>
              {opciones.metas.length > 0 && (
                <optgroup label="Suma a una meta">
                  {opciones.metas.map((m) => (
                    <option key={m.id} value={`meta:${m.id}`}>
                      {m.nombre} (faltan {formatSoles(m.falta)})
                    </option>
                  ))}
                </optgroup>
              )}
              {opciones.deudas.length > 0 && (
                <optgroup label="Abono a una deuda tuya">
                  {opciones.deudas.map((d) => (
                    <option key={d.id} value={`deuda:${d.id}`}>
                      {d.nombre} (debes {formatSoles(d.falta)})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted">Voucher (opcional)</h2>
          <VoucherInput existente={inicial.voucher} value={voucher} onChange={setVoucher} />
        </section>

        {state.error && <Alert>{state.error}</Alert>}

        <BarraGuardar>
        <Button type="submit" variant="primary" disabled={pending} className="min-h-12 w-full">
          {pending ? (voucher.file ? "Subiendo voucher…" : "Guardando…") : modo === "crear" ? "Guardar pago" : "Guardar cambios"}
        </Button>
        </BarraGuardar>
    </form>
  );
}
