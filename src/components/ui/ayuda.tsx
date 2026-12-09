"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

const ANCHO = 288;
const MARGEN = 8;

/**
 * Botón "(?)" que explica qué hace una función y para qué sirve. Con mouse se
 * abre al pasar por encima; un clic (o Enter) lo deja fijo hasta hacer clic
 * afuera, Escape o volver a hacer clic.
 *
 * El panel usa la Popover API (`popover="manual"`): va a la capa superior,
 * así no lo recortan las tarjetas ni el `overflow` de un diálogo o una tabla.
 * Es manual y no `auto` porque el cierre automático de `auto` cierra el panel
 * en el `pointerdown` sobre el propio botón y el clic lo vuelve a abrir.
 */
export function Ayuda({
  texto,
  titulo,
  dataCy,
}: {
  texto: string;
  /** Nombre de la función; lo lee el lector de pantalla en el botón. */
  titulo?: string;
  dataCy?: string;
}) {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLSpanElement>(null);
  // Fijo = abierto por clic: no se cierra al sacar el mouse.
  const fijo = useRef(false);
  const [abierto, setAbierto] = useState(false);

  const mostrar = useCallback(() => {
    const b = boton.current;
    const p = panel.current;
    if (!b || !p || p.matches(":popover-open")) return;
    const r = b.getBoundingClientRect();
    const ancho = Math.min(ANCHO, window.innerWidth - MARGEN * 2);
    const left = Math.min(
      Math.max(r.left + r.width / 2 - ancho / 2, MARGEN),
      window.innerWidth - ancho - MARGEN
    );
    // Arriba del botón si abajo queda poco espacio y arriba hay más.
    const abajo = window.innerHeight - r.bottom;
    const arriba = abajo < 180 && r.top > abajo;
    Object.assign(p.style, {
      width: `${ancho}px`,
      left: `${left}px`,
      right: "auto",
      top: arriba ? "auto" : `${r.bottom + 6}px`,
      bottom: arriba ? `${window.innerHeight - r.top + 6}px` : "auto",
    });
    p.showPopover();
    setAbierto(true);
  }, []);

  const ocultar = useCallback(() => {
    fijo.current = false;
    if (panel.current?.matches(":popover-open")) panel.current.hidePopover();
    setAbierto(false);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!boton.current?.contains(t) && !panel.current?.contains(t)) ocultar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Que Escape no cierre también el diálogo que lo contiene.
      e.preventDefault();
      e.stopPropagation();
      ocultar();
      boton.current?.focus();
    };
    // Es `fixed`: al desplazar quedaría lejos del botón.
    const mover = (e: Event) => {
      if (!panel.current?.contains(e.target as Node)) ocultar();
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla, true);
    window.addEventListener("scroll", mover, { capture: true, passive: true });
    window.addEventListener("resize", ocultar);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla, true);
      window.removeEventListener("scroll", mover, { capture: true });
      window.removeEventListener("resize", ocultar);
    };
  }, [abierto, ocultar]);

  return (
    <>
      <button
        ref={boton}
        type="button"
        aria-label={titulo ? `Ayuda: ${titulo}` : "Ayuda"}
        aria-expanded={abierto}
        aria-controls={id}
        data-cy={dataCy ? `${dataCy}-ayuda` : undefined}
        onClick={() => {
          if (abierto && fijo.current) return ocultar();
          fijo.current = true;
          mostrar();
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") mostrar();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse" && !fijo.current) ocultar();
        }}
        onBlur={(e) => {
          // Salir con Tab lo cierra; un clic dentro del panel no (es enfocable).
          if (!panel.current?.contains(e.relatedTarget as Node | null)) ocultar();
        }}
        // El área de toque llega a 36px con el `before:` sin agrandar el círculo.
        className="relative inline-grid h-[1.125rem] w-[1.125rem] shrink-0 cursor-help place-items-center rounded-full border border-border-strong align-middle text-[0.6875rem] font-semibold leading-none text-muted-foreground transition-colors before:absolute before:-inset-2 before:content-[''] hover:border-accent hover:text-foreground focus-visible:border-accent focus-visible:text-foreground focus-visible:shadow-[0_0_0_3px_var(--ring)] focus-visible:outline-none aria-expanded:border-accent aria-expanded:text-foreground"
      >
        ?
      </button>
      {/* Todo `span`: así se puede poner dentro de un título o un párrafo. */}
      <span
        ref={panel}
        id={id}
        popover="manual"
        role="note"
        tabIndex={-1}
        data-cy={dataCy ? `${dataCy}-ayuda-texto` : undefined}
        className="m-0 rounded-md border border-border bg-surface-raised p-3 text-left text-small font-normal normal-case leading-snug tracking-normal text-foreground shadow-lg outline-none"
      >
        {titulo && <span className="mb-1 block font-semibold">{titulo}</span>}
        <span className="block text-muted-foreground">{texto}</span>
      </span>
    </>
  );
}
