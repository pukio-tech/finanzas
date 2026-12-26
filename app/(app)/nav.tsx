"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  ChartLine,
  ChevronRight,
  HandCoins,
  House,
  PiggyBank,
  Plus,
  Receipt,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Sheet } from "@/components/sheet";
import { cx } from "@/components/ui";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/pagos", label: "Pagos", icon: Receipt },
  { href: "/metas", label: "Metas", icon: Target },
  { href: "/mas", label: "Mi plata", icon: Wallet },
];

const NAV_MI_PLATA: NavItem[] = [
  { href: "/ingresos", label: "Ingresos", icon: Banknote },
  { href: "/ahorros", label: "Ahorros", icon: PiggyBank },
  { href: "/deudas", label: "Deudas", icon: HandCoins },
  { href: "/proyeccion", label: "Proyección", icon: ChartLine },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// usePathname() se lee dentro de <Suspense> (ver layout); el fallback se dibuja sin item activo.
export function SideNav() {
  return <SideNavView pathname={usePathname()} />;
}

export function SideNavFallback() {
  return <SideNavView pathname="" />;
}

// Menú lateral para pantallas medianas y grandes.
function SideNavView({ pathname }: { pathname: string }) {
  const enlace = ({ href, label, icon: Icon }: NavItem) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cx(
          "flex min-h-10 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors",
          active ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-surface-muted hover:text-foreground",
        )}
      >
        <Icon className="size-5" aria-hidden />
        {label}
      </Link>
    );
  };
  return (
    <nav className="flex flex-col gap-1" aria-label="Principal">
      {NAV_ITEMS.map(enlace)}
      <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">{NAV_MI_PLATA.map(enlace)}</div>
    </nav>
  );
}

const BOTTOM_ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/pagos", label: "Pagos", icon: Receipt },
  { href: "/metas", label: "Metas", icon: Target },
  { href: "/mas", label: "Mi plata", icon: Wallet },
];

// Secciones que se abren desde "Mi plata".
const MI_PLATA = ["/mas", "/ingresos", "/ahorros", "/deudas", "/proyeccion"];

const ANOTAR: (NavItem & { ayuda: string })[] = [
  { href: "/pagos/nuevo", label: "Pagué algo", ayuda: "Un gasto, con voucher si tienes", icon: Receipt },
  { href: "/ingresos?cobrar=1", label: "Me pagaron", ayuda: "Un cobro de tu sueldo", icon: Banknote },
  { href: "/metas?separar=1", label: "Separar para una meta", ayuda: "Sale de tu dinero libre", icon: Target },
  { href: "/ahorros?agregar=1", label: "Entró a mis ahorros", ayuda: "Plata que juntas aparte", icon: PiggyBank },
  { href: "/deudas", label: "Deuda o préstamo", ayuda: "Lo que debes o te deben", icon: HandCoins },
];

// Botón que abre "¿Qué quieres anotar?".
function Anotar({ className, label, boton }: { className: string; label?: string; boton: ReactNode }) {
  return (
    <Sheet titulo="¿Qué quieres anotar?" label={label} className={className} boton={boton}>
      <div className="-mx-4 divide-y divide-border">
        {ANOTAR.map(({ href, label, ayuda, icon: Icon }) => (
          <Link key={href} href={href} className="flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-surface-muted active:bg-surface-muted">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-muted">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              {label}
              <span className="block text-[13px] leading-4 text-muted">{ayuda}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
          </Link>
        ))}
      </div>
    </Sheet>
  );
}

const botonLateral =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-accent px-4 font-medium text-accent-foreground transition-transform active:scale-[0.98]";
const contenidoLateral = (
  <>
    <Plus className="size-5" aria-hidden />
    Anotar
  </>
);

// El mismo botón "+" del celular, en el menú lateral.
export function AnotarLateral() {
  return <Anotar className={botonLateral} boton={contenidoLateral} />;
}

export function AnotarLateralFallback() {
  return <span className={botonLateral}>{contenidoLateral}</span>;
}

export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

const botonAnotar =
  "flex size-14 items-center justify-center rounded-[18px] bg-accent text-accent-foreground transition-transform active:scale-[0.97]";

export function BottomNavFallback() {
  return <BottomNavView pathname="" />;
}

// Barra inferior para celular, con el botón central de anotar. Los detalles y formularios
// no la muestran: ahí van sus propias acciones (components/action-bar.tsx).
function BottomNavView({ pathname }: { pathname: string }) {
  const visible = pathname === "" || pathname === "/" || /^\/(pagos|metas|mas|ingresos|ahorros|deudas|proyeccion)$/.test(pathname);
  if (!visible) return null;

  const items = BOTTOM_ITEMS.map(({ href, label, icon: Icon }) => {
    const active = href === "/mas" ? MI_PLATA.includes(pathname) : pathname === href;
    return (
      <Link
        key={href}
        href={href}
        className={cx(
          "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs",
          active ? "font-medium text-accent" : "text-muted",
        )}
        aria-current={active ? "page" : undefined}
      >
        <Icon className="size-6" aria-hidden />
        {label}
      </Link>
    );
  });

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center px-2">
        {items.slice(0, 2)}
        <div className="flex flex-1 justify-center">
          {pathname === "" ? (
            <span className={botonAnotar}>
              <Plus className="size-7" aria-hidden />
            </span>
          ) : (
            <Anotar className={botonAnotar} label="Anotar" boton={<Plus className="size-7" aria-hidden />} />
          )}
        </div>
        {items.slice(2)}
      </div>
    </nav>
  );
}
