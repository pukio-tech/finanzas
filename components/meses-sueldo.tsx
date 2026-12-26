import { formatSoles, nombreMes } from "@/lib/format";
import { cx } from "./ui";

type Mes = { anio: number; mes: number; esperado: number; recibido: number; falta: number; vencido: boolean; actual: boolean };

// Un tramo por mes: lleno = cobrado, a medias = cobrado en parte, ámbar = te lo deben.
export function MesesSueldo({ meses }: { meses: Mes[] }) {
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${meses.length}, minmax(0, 1fr))` }}>
      {meses.map((m) => {
        const debe = m.vencido && m.falta > 0;
        const estado =
          m.esperado === 0
            ? "sin ingreso"
            : m.falta === 0
              ? "cobrado"
              : `${m.recibido > 0 ? `cobraste ${formatSoles(m.recibido)}, ` : ""}faltan ${formatSoles(m.falta)}`;
        return (
          <li key={`${m.anio}-${m.mes}`} aria-label={`${nombreMes(m.mes)} ${m.anio}: ${estado}`} className="flex flex-col gap-1.5">
            <div className={cx("h-2 overflow-hidden rounded-full", debe ? "bg-warning-fill" : "bg-surface-muted")}>
              <div className="h-full bg-accent" style={{ width: `${m.esperado > 0 ? (m.recibido / m.esperado) * 100 : 0}%` }} />
            </div>
            <span
              className={cx(
                "text-center text-[13px] leading-4",
                debe ? "font-medium text-warning" : m.actual ? "font-medium" : "text-muted",
              )}
            >
              {nombreMes(m.mes).slice(0, 3).toLowerCase()}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
