import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChartLine, ChevronRight, LogOut, SlidersHorizontal } from "lucide-react";
import { itemMenu } from "@/components/menu-acciones";
import { PageHeader } from "@/components/page-header";
import { Sheet } from "@/components/sheet";
import { Card } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getPlan } from "@/lib/data";
import { cerrarSesion } from "../../(auth)/actions";
import { PlanForm } from "../proyeccion/plan-form";

export const metadata: Metadata = { title: "Tu perfil" };

export default function PerfilPage() {
  return (
    <div className="flex max-w-xl flex-col gap-5 pb-6">
      <PageHeader title="Tu perfil" back={{ href: "/", label: "Inicio" }} />
      <Suspense fallback={<div className="h-36 animate-pulse rounded-2xl bg-surface-muted" />}>
        <Datos />
      </Suspense>
      <Card flush className="divide-y divide-border">
        <Link href="/personalizar" className={itemMenu}>
          <SlidersHorizontal className="size-5 text-muted" aria-hidden />
          <span className="flex-1 py-2.5">
            Personalizar inicio
            <span className="block text-[13px] leading-4 text-muted">Elige qué secciones ves y en qué orden</span>
          </span>
          <ChevronRight className="size-4 text-muted" aria-hidden />
        </Link>
        <Suspense fallback={<div className="h-16" />}>
          <Plan />
        </Suspense>
      </Card>
      <form action={cerrarSesion}>
        <button type="submit" className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-surface px-4 text-danger active:bg-surface-muted">
          <LogOut className="size-5" aria-hidden />
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

async function Datos() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col items-center py-2 text-center">
      <span className="mb-3 flex size-18 items-center justify-center rounded-full bg-accent-soft text-[28px] font-medium text-accent">
        {user.nombre.trim().charAt(0).toUpperCase()}
      </span>
      <p className="max-w-full truncate text-lg font-medium">{user.nombre}</p>
      <p className="max-w-full truncate text-sm text-muted">{user.email}</p>
    </div>
  );
}

async function Plan() {
  const plan = await getPlan();
  return (
    <Sheet
      titulo="Tu dinero"
      className={itemMenu}
      boton={
        <>
          <ChartLine className="size-5 text-muted" aria-hidden />
          <span className="flex-1 py-2.5">
            Gastos fijos y dinero libre
            <span className="block text-[13px] leading-4 text-muted">Corrige los montos de tu proyección</span>
          </span>
          <ChevronRight className="size-4 text-muted" aria-hidden />
        </>
      }
    >
      {/* La key actualiza los campos cuando el dinero libre cambia por otro movimiento. */}
      <PlanForm key={`${plan.ahorroActual}-${plan.gastoMensual}`} {...plan} />
    </Sheet>
  );
}
