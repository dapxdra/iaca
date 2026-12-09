"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { Ayuda } from "@/components/ui/ayuda";
import { useToast } from "@/components/ui/toast";
import { ayudaContent } from "@/config/site";
import { formatDate } from "@/lib/format";
import { idleFormState, type FormState } from "@/lib/form";
import { enteroPagadoAction } from "../actions";

/**
 * Casilla "Entero del banco pagado" de un proyecto. Se guarda al marcarla
 * (igual que los estados de segundo plano); si falla, al revalidar vuelve a
 * su valor real. Sin `editable` solo muestra el estado.
 */
export function EnteroControl({
  id,
  pagado,
  pagadoAt,
  pagadoPor,
  editable,
}: {
  id: string;
  pagado: boolean;
  pagadoAt: string | null;
  pagadoPor: string | null;
  editable: boolean;
}) {
  const [state, formAction, pending] = useActionState(enteroPagadoAction, idleFormState);
  const toast = useToast();
  const handled = useRef<FormState | null>(null);

  useEffect(() => {
    if (state === handled.current || state.status !== "error") return;
    handled.current = state;
    toast({ tone: "error", title: "No se pudo guardar", description: state.message });
  }, [state, toast]);

  const detalle = pagado
    ? [pagadoAt && `el ${formatDate(pagadoAt)}`, pagadoPor && `por ${pagadoPor}`]
        .filter(Boolean)
        .join(" ") || "Pagado"
    : "Pendiente de pago";

  return (
    <form
      // `key`: si el guardado falla, la casilla vuelve a lo que hay en la base.
      key={String(pagado)}
      onChange={(e) => {
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      data-cy="proyecto-entero"
      aria-busy={pending}
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-3 py-2 ${
        pagado ? "border-success/30 bg-success/8" : "border-warning/30 bg-warning/8"
      }`}
    >
      <input type="hidden" name="id" value={id} />
      <label
        className={`flex items-center gap-2 text-small font-medium text-foreground ${
          editable ? "cursor-pointer" : ""
        }`}
      >
        <input
          type="checkbox"
          name="entero_pagado"
          defaultChecked={pagado}
          disabled={!editable || pending}
          data-cy="proyecto-entero-check"
          className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-default"
        />
        Entero del banco pagado
      </label>
      <Ayuda texto={ayudaContent.proyecto.entero} titulo="Entero del banco" dataCy="proyecto-entero" />
      <span
        className={`text-small ${pagado ? "text-success" : "text-warning"}`}
        data-cy="proyecto-entero-detalle"
      >
        {detalle}
      </span>
    </form>
  );
}
