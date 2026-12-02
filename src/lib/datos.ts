// Carga de los JSON estáticos de `public/datos/`.

import { useEffect, useState } from "react";
import type {
  Covariables,
  Datos,
  Efecto,
  Extension,
  Heterogeneidad,
  MunicipiosArchivo,
  PanelArchivo,
  Resumen,
  Robustez,
  SucursalesArchivo,
  Temas,
  Uso,
} from "./tipos";

const BASE = `${import.meta.env.BASE_URL}datos/`;

async function json<T>(nombre: string): Promise<T> {
  const r = await fetch(`${BASE}${nombre}.json`);
  if (!r.ok) throw new Error(`No se pudo leer ${nombre}.json (HTTP ${r.status}).`);
  return (await r.json()) as T;
}

export async function cargarDatos(): Promise<Datos> {
  const [
    municipios,
    panel,
    sucursales,
    efectos,
    robustez,
    heterogeneidad,
    extensiones,
    resumen,
    uso,
    temas,
    covariables,
  ] = await Promise.all([
      json<MunicipiosArchivo>("municipios"),
      json<PanelArchivo>("panel"),
      json<SucursalesArchivo>("sucursales"),
      json<Efecto[]>("efectos"),
      json<Robustez>("robustez"),
      json<Heterogeneidad[]>("heterogeneidad"),
      json<Extension[]>("extensiones"),
      json<Resumen>("resumen"),
      json<Uso>("uso"),
      json<Temas>("temas"),
      json<Covariables>("covariables"),
    ]);
  return {
    municipios,
    panel,
    sucursales,
    efectos,
    robustez,
    heterogeneidad,
    extensiones,
    resumen,
    uso,
    temas,
    covariables,
  };
}

export function urlDatos(nombre: string): string {
  return `${BASE}${nombre}`;
}

/** Claves de estado en orden INEGI ("01"–"32"). `Object.keys` pondría "10"–"32" antes de "01"–"09":
 * JavaScript ordena primero las claves que parecen enteros. */
export function clavesEstados(estados: Record<string, string>): string[] {
  return Object.keys(estados).sort();
}

/** Variante de controles que compara solo por fecha de apertura, sin los que nunca abren. */
export const SOLO_CALENDARIO = "H1c solo municipios que alguna vez abren";

/** Mayor efecto (% de la media previa) que el IC al 90% no descarta en EACP comparando solo por
 * calendario: la salvedad del nulo financiero. */
export function cotaCalendarioEacp(robustez: Robustez): number | null {
  const fila = robustez.controles.find((c) => c.r === "eacp" && c.v === SOLO_CALENDARIO);
  return fila ? Math.max(Math.abs(fila.lo), Math.abs(fila.hi)) : null;
}

export type Estado<T> = { estado: "cargando" } | { estado: "listo"; datos: T } | { estado: "error"; mensaje: string };

export function useDatos(): Estado<Datos> {
  const [estado, setEstado] = useState<Estado<Datos>>({ estado: "cargando" });
  useEffect(() => {
    let vivo = true;
    cargarDatos()
      .then((datos) => vivo && setEstado({ estado: "listo", datos }))
      .catch((e: unknown) =>
        vivo && setEstado({ estado: "error", mensaje: e instanceof Error ? e.message : String(e) }),
      );
    return () => {
      vivo = false;
    };
  }, []);
  return estado;
}
