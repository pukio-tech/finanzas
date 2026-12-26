import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cx } from "./ui";

export function PageHeader({
  title,
  back,
  mobileBack = back,
  action,
  mobileAction,
  barra,
  subtitle,
}: {
  title: string;
  back?: { href: string; label: string };
  // A dónde vuelve en celular, si es distinto (por ejemplo, a "Mi plata").
  mobileBack?: { href: string; label: string };
  action?: ReactNode;
  // Acción del encabezado en celular; sin ella se usa `action`.
  mobileAction?: ReactNode;
  // Acciones principales (ActionBar): abajo en celular, junto al título en escritorio.
  barra?: ReactNode;
  subtitle?: ReactNode;
}) {
  return (
    <div className="md:flex md:items-end md:justify-between md:gap-4 md:pb-2">
      {/* Celular: barra compacta con volver, o título grande en las pestañas. */}
      {mobileBack ? (
        <header className="-mx-3 grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center md:hidden">
          <Link href={mobileBack.href} aria-label={`Volver a ${mobileBack.label}`} className="flex size-11 items-center justify-center">
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
          <h1 className="truncate text-center text-[17px] font-medium">{title}</h1>
          {mobileAction}
        </header>
      ) : (
        <header className="flex min-h-11 items-center justify-between gap-3 pt-2 md:hidden">
          <h1 className="min-w-0 text-[28px] leading-9 font-medium tracking-tight">{title}</h1>
          {mobileAction ?? action}
        </header>
      )}

      <header className="flex min-w-0 flex-1 flex-col gap-1 pt-1 max-md:hidden">
        {back && (
          <Link href={back.href} className="-ml-2 flex min-h-11 w-fit items-center gap-0.5 px-2 text-sm text-accent">
            <ChevronLeft className="size-4.5" aria-hidden />
            {back.label}
          </Link>
        )}
        <h1 className="text-[28px] leading-9 font-medium tracking-tight break-words">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </header>
      {barra}
      {(action ?? mobileAction) && <div className="shrink-0 max-md:hidden">{action ?? mobileAction}</div>}
    </div>
  );
}

// Cifra principal de una pantalla.
export function Cifra({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className={cx("text-[40px] leading-12 font-medium tracking-tight", className)}>{children}</p>
    </div>
  );
}
