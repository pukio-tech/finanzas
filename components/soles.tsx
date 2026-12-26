import { cx } from "./ui";

const cifra = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Monto en soles como en un recibo: "S/" pequeño y gris, cifras de ancho fijo.
// Es el detalle propio de la app: se usa en todos los montos que se muestran solos.
export function Soles({ value, className, tono }: { value: number; className?: string; tono?: "hero" }) {
  return (
    <span className={cx("whitespace-nowrap tabular-nums", className)}>
      <span className={cx(tono === "hero" ? "text-hero-muted" : "text-muted", "mr-[0.2em] align-[0.08em] text-[max(0.68em,11px)] font-normal")}>S/</span>
      {value < 0 && "−"}
      {cifra.format(Math.abs(value))}
    </span>
  );
}
