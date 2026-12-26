import type { ReactNode } from "react";
import Link from "next/link";
import { Ellipsis, Pencil } from "lucide-react";
import { Sheet } from "./sheet";

export const itemMenu = "flex min-h-14 w-full items-center gap-3 px-4 text-left hover:bg-surface-muted active:bg-surface-muted";

// Botón "⋯" del encabezado: editar, eliminar y acciones poco frecuentes.
export function MenuAcciones({ titulo, editar, children }: { titulo: string; editar: string; children?: ReactNode }) {
  return (
    <Sheet
      titulo={titulo}
      label="Más acciones"
      boton={<Ellipsis className="size-6" aria-hidden />}
      className="flex size-11 items-center justify-center md:rounded-xl md:border md:border-border md:bg-surface"
    >
      <div className="-mx-4 divide-y divide-border">
        <Link href={editar} className={itemMenu}>
          <Pencil className="size-4.5 text-muted" aria-hidden />
          Editar
        </Link>
        {children}
      </div>
    </Sheet>
  );
}
