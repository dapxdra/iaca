"use client";

import { useState } from "react";
import { Field, Select } from "@/components/ui/field";
import {
  CANTONES_POR_PROVINCIA,
  DISTRITOS_POR_CANTON,
  PROVINCIAS,
  type Provincia,
} from "@/lib/costa-rica";

type Ubicacion = { provincia: string; canton: string; distrito: string };

/**
 * Provincia → cantón → distrito con las mismas listas que el formulario de
 * contacto (src/lib/costa-rica.ts). Cambiar un nivel limpia los de abajo.
 * Los tres son opcionales; el servidor valida la combinación con
 * `errorUbicacion`.
 */
export function UbicacionFields({
  errors,
  inicial,
  dataCy,
}: {
  errors: Record<string, string | undefined>;
  inicial: Ubicacion;
  /** Prefijo de los `data-cy`: `<dataCy>-provincia`, `-canton`, `-distrito`. */
  dataCy: string;
}) {
  const [ubicacion, setUbicacion] = useState(inicial);
  const { provincia, canton, distrito } = ubicacion;

  const cantones: readonly string[] = esProvincia(provincia) ? CANTONES_POR_PROVINCIA[provincia] : [];
  const distritos: readonly string[] =
    (DISTRITOS_POR_CANTON as Record<string, readonly string[]>)[canton] ?? [];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Provincia" htmlFor="provincia" error={errors.provincia}>
        <Select
          id="provincia"
          name="provincia"
          value={provincia}
          onChange={(e) => setUbicacion({ provincia: e.target.value, canton: "", distrito: "" })}
          autoComplete="address-level1"
          data-cy={`${dataCy}-provincia`}
          aria-invalid={Boolean(errors.provincia)}
        >
          <option value="">Sin especificar</option>
          <FueraDeLista valor={provincia} lista={PROVINCIAS} />
          {PROVINCIAS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Cantón" htmlFor="canton" error={errors.canton}>
        <Select
          id="canton"
          name="canton"
          value={canton}
          onChange={(e) => setUbicacion({ provincia, canton: e.target.value, distrito: "" })}
          disabled={!provincia}
          autoComplete="address-level2"
          data-cy={`${dataCy}-canton`}
          aria-invalid={Boolean(errors.canton)}
        >
          <option value="">{provincia ? "Sin especificar" : "Elegí la provincia"}</option>
          <FueraDeLista valor={canton} lista={cantones} />
          {cantones.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Distrito" htmlFor="distrito" error={errors.distrito}>
        <Select
          id="distrito"
          name="distrito"
          value={distrito}
          onChange={(e) => setUbicacion({ provincia, canton, distrito: e.target.value })}
          disabled={!canton}
          autoComplete="address-level3"
          data-cy={`${dataCy}-distrito`}
          aria-invalid={Boolean(errors.distrito)}
        >
          <option value="">{canton ? "Sin especificar" : "Elegí el cantón"}</option>
          <FueraDeLista valor={distrito} lista={distritos} />
          {distritos.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

/**
 * Un registro viejo puede traer un valor escrito a mano que no está en la
 * lista: se muestra como opción aparte en vez de borrarlo en silencio al
 * guardar, y el servidor pide corregirlo.
 */
export function FueraDeLista({ valor, lista }: { valor: string; lista: readonly string[] }) {
  if (!valor || lista.includes(valor)) return null;
  return <option value={valor}>{valor} (fuera de lista)</option>;
}

function esProvincia(valor: string): valor is Provincia {
  return (PROVINCIAS as readonly string[]).includes(valor);
}
