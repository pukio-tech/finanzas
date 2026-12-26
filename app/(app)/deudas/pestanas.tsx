"use client";

import { useState, type ReactNode } from "react";
import { cx } from "@/components/ui";

type Pestana = { id: string; label: string; total: ReactNode; contenido: ReactNode };

// En celular se ve un grupo a la vez; en escritorio, los dos lado a lado.
export function Pestanas({ pestanas }: { pestanas: Pestana[] }) {
  const [activa, setActiva] = useState(pestanas[0].id);
  return (
    <>
      <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-surface-muted p-1 md:hidden">
        {pestanas.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={activa === p.id}
            onClick={() => setActiva(p.id)}
            className={cx("flex min-h-15 flex-col items-center justify-center rounded-[10px]", activa === p.id && "bg-surface")}
          >
            <span className="text-[13px] leading-4 text-muted">{p.label}</span>
            <span className="text-lg font-medium">{p.total}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-8">
        {pestanas.map((p) => (
          <div key={p.id} className={cx("min-w-0", activa !== p.id && "max-md:hidden")}>
            {p.contenido}
          </div>
        ))}
      </div>
    </>
  );
}
