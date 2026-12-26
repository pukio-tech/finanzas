"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";

const CerrarContext = createContext<(() => void) | null>(null);

// Cierra la hoja que contiene a este componente (null si no está dentro de una).
export function useCerrarHoja() {
  return useContext(CerrarContext);
}

// Hoja que sube desde abajo, como en una app. Con `abrir`, también se abre sola
// cuando la URL trae ?abrir=<nombre> (así un enlace lleva directo a la acción).
export function Sheet({
  titulo,
  boton,
  className,
  label,
  abrir,
  children,
}: {
  titulo: string;
  boton: ReactNode;
  className?: string;
  label?: string;
  abrir?: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const tituloId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const desdeUrl = useSearchParams().get("abrir");
  const pedida = Boolean(abrir) && desdeUrl === abrir;

  const cerrar = useCallback(() => dialogRef.current?.close(), []);

  useEffect(() => {
    // En escritorio el botón está oculto y el formulario ya se ve en la página.
    const oculta = botonRef.current?.offsetParent === null;
    if (pedida && !oculta && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [pedida]);

  // Next conserva las páginas al navegar: sin esto, la hoja seguiría abierta al volver.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        className={className}
        onClick={() => dialogRef.current?.showModal()}
      >
        {boton}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={tituloId}
        onClose={() => {
          if (pedida) router.replace(pathname, { scroll: false });
        }}
        onClick={(e) => {
          // Clic en el fondo oscuro o en un enlace de la hoja.
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) cerrar();
        }}
        className="hoja m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-surface p-0 text-left text-foreground backdrop:bg-black/50 md:m-auto md:max-w-md md:rounded-2xl"
      >
        <div className="flex flex-col gap-4 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto h-1 w-9 rounded-full bg-border md:hidden" aria-hidden />
          <div className="flex items-center justify-between gap-3">
            <h2 id={tituloId} className="min-w-0 text-xl font-medium break-words">
              {titulo}
            </h2>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <CerrarContext value={cerrar}>{children}</CerrarContext>
        </div>
      </dialog>
    </>
  );
}
