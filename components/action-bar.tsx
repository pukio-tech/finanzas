import type { ReactNode } from "react";
import { cx } from "./ui";

const boton =
  "flex min-h-13 flex-1 items-center justify-center rounded-[14px] px-4 font-medium transition-transform active:scale-[0.98] md:min-h-11 md:flex-none md:rounded-xl md:px-5 md:text-sm";
export const botonBarra = {
  primary: cx(boton, "bg-accent text-accent-foreground"),
  secondary: cx(boton, "border border-border bg-surface"),
};

// Acciones de una pantalla de detalle, al alcance del pulgar en celular y junto al título en escritorio.
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:shrink-0 md:border-0 md:bg-transparent md:p-0">
      <div className="mx-auto flex max-w-lg gap-2">{children}</div>
    </div>
  );
}

// El botón de guardar de un formulario: fijo abajo en celular, normal en escritorio.
export function BarraGuardar({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-border max-md:bg-surface max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}
