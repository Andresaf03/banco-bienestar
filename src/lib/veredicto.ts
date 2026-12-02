// Lectura de un efecto con la regla preregistrada: nulo informativo si el IC al 90% cae dentro de
// ±umbral de la media previa; efecto si el IC al 95% excluye el cero; si no, no informativo.

import { intervalo, pct } from "./formato";

export type Lectura = "nulo informativo" | "efecto" | "no informativo";

export interface Estimacion {
  /** efecto en % de la media previa */
  pct: number;
  /** IC al 90% en % de la media previa */
  lo: number;
  hi: number;
  /** p bilateral */
  p: number;
}

export function leer(e: Estimacion, umbral: number): Lectura {
  if (e.lo >= -umbral && e.hi <= umbral) return "nulo informativo";
  if (e.p < 0.05) return "efecto";
  return "no informativo";
}

/** Frase para el usuario; `mayuscula = false` cuando va después de dos puntos. */
export function frase(e: Estimacion, umbral: number, mayuscula = true): string {
  const texto = fraseBase(e, umbral);
  return mayuscula ? texto : texto.charAt(0).toLowerCase() + texto.slice(1);
}

function fraseBase(e: Estimacion, umbral: number): string {
  const base = `Efecto de ${pct(e.pct)} con intervalo al 90% de ${intervalo(e.lo, e.hi)}`;
  switch (leer(e, umbral)) {
    case "nulo informativo":
      return `${base}. Como cabe dentro de ±${umbral}%, se descartan efectos de ${umbral}% o más en cualquier dirección.`;
    case "efecto":
      return `${base}, distinto de cero.`;
    default:
      // Sin umbral (primera etapa) solo cabe decir que no es distinto de cero.
      return umbral > 0
        ? `${base}. No es distinto de cero, pero tampoco cabe dentro de ±${umbral}%: con estos datos no se puede decidir.`
        : `${base}, que no es distinto de cero.`;
  }
}
