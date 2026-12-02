// Estructura de los JSON de `public/datos/` (los escribe `app/datos/exportar.py`).

export interface Municipio {
  /** clave INEGI de 5 dígitos */
  c: string;
  n: string | null;
  /** clave del estado */
  e: string;
  /** trimestre de la primera sucursal (2019T1 = 1; 0 = nunca hasta 2025T4) */
  G: number;
  pob: number | null;
  /** adultos con el denominador fijo de 2022T4 */
  ad: number | null;
  /** grado de marginación 2020 (CONAPO) */
  mg: string | null;
  im: number | null;
  /** sin banca múltiple en 2019 */
  des: boolean;
  /** ya tenía sucursal en 2019T1 (sale de la estimación) */
  ya: boolean;
  /** fecha que podría ser de Banjército (sale de la estimación) */
  sos: boolean;
}

export interface MunicipiosArchivo {
  estados: Record<string, string>;
  /** polígono del Marco Geoestadístico → clave del panel (municipios nuevos) */
  poligonos: Record<string, string>;
  municipios: Municipio[];
}

export type VarPanel = "privado" | "bm" | "eacp" | "total";

export interface PanelArchivo {
  t: number[];
  periodos: string[];
  /** vars[v][i * T + k]: municipio i (orden de municipios.json), trimestre k */
  vars: Record<VarPanel, (number | null)[]>;
}

export interface SucursalesArchivo {
  t: number[];
  periodos: string[];
  n: (number | null)[];
}

export interface PuntoEvento {
  e: number;
  att: number;
  ee: number;
  lo: number;
  hi: number;
}

export interface Cabecera {
  att: number;
  ee: number;
  ic90: [number, number];
  media: number;
  pct: number;
  cota: number;
  mde80: number;
  p: number;
  p_rw: number | null;
  wald_p: number;
  nulo: boolean;
  tratadas: number;
  controles: number;
}

export type Estimador = "cs" | "apilado" | "twfe";

export interface Efecto {
  clave: string;
  nombre: string;
  grupo: string;
  detalle: string;
  unidad: string;
  cabecera: Cabecera;
  apilado: { pct: number; cota: number; wald_p: number } | null;
  evento: Partial<Record<Estimador, PuntoEvento[]>>;
  cohortes: { g: number; att: number; ee: number; lo: number; hi: number }[];
  honest: { m: number; lo: number; hi: number }[] | null;
}

export interface Intervalo {
  pct: number;
  lo: number;
  hi: number;
}

export interface Robustez {
  estimadores: ({ r: string; est: string } & Intervalo)[];
  permutacion: { observado: number; p: number; n: number; distribucion: number[] };
  sin_estado: ({ e: string } & Intervalo)[];
  placebo: Intervalo & { wald_p: number };
  vecinos: Intervalo & { tratadas: number; controles: number };
  controles: ({ r: string; v: string; tratadas: number; controles: number } & Intervalo)[];
  honest_sd: { m: number; lo: number; hi: number }[];
  /** Cada decisión discrecional tomada de la otra forma (Simmons et al. 2011); la primera fila es la principal. */
  decisiones: Record<"privado" | "bm" | "eacp" | "denue", Decision[]>;
}

export interface Decision extends Intervalo {
  v: string;
  wald_p: number;
  tratadas: number;
  controles: number;
}

export interface Heterogeneidad extends Intervalo {
  r: string;
  dim: "desierto_bancario" | "grado_marginacion_2020" | "tamano_localidad";
  grupo: string;
  tratadas: number;
  unidades: number;
  p_dif: number | null;
}

export interface Extension extends Intervalo {
  nombre: string;
  fuente: string;
  lectura: "nulo informativo" | "no informativo" | "reprueba la pre-prueba" | "efecto";
  nota: string | null;
}

export interface Resumen {
  sucursales_2019: number;
  sucursales_2024: number;
  municipios: number;
  sin_bm_2019: number;
  tarjetas_bb: number;
  tarjetas_bb_ee: number;
  /** transacciones por tarjeta y trimestre en los cajeros del banco (mediana, e = 1…11) */
  transacciones_por_tarjeta: number;
  /** centro del efecto, en % de la media previa, con fechas barajadas solo entre las tratadas */
  deriva_nunca: number;
  sesoi: number;
  min_cohorte: number;
}

export interface EstimacionUso {
  att: number;
  ee: number;
  lo: number;
  hi: number;
  media: number;
  wald_p: number;
  tratadas: number;
  controles: number;
}

export type SerieUso =
  | "capt_total_bd_pc"
  | "cred_total_bd_pc"
  | "tarjetas_debito_bd_pc"
  | "capt_plazo_bd_pc"
  | "cred_personal_bd_pc"
  | "transacciones_cajeros_bd_pc";

/** Fase 6 (descriptivo): acceso al cobro de los programas. */
export interface Acceso {
  /** Adultos de 65+: % a 10 km o menos y km promedio a la sucursal más cercana, por corte. */
  serie: { corte: string; grupo: string; cota: "central" | "optimista" | "pesimista"; pct10: number; km: number }[];
  /** ENIF, entre quienes reciben apoyos de gobierno. */
  enif: Record<"2021" | "2024", { cuenta: number; cuenta_rural: number; sucursal: number; minutos_rural: number }>;
  /** Transacciones en cajeros del banco por beneficiario y bimestre (2026). */
  cobro: { tratado: number; sin_sucursal: number };
  /** Foto del padrón (oct-2026): beneficiarios por 100 habitantes, tratados − sin apertura, ajustado. */
  foto: { benef: number; benef_ee: number };
}

export interface Uso {
  estimaciones: Partial<Record<SerieUso, EstimacionUso & { evento: PuntoEvento[] }>> &
    Record<"capt_total_bd_pc" | "cred_total_bd_pc" | "tarjetas_debito_bd_pc", EstimacionUso & { evento: PuntoEvento[] }>;
  acceso: Acceso | null;
  transacciones_cajero: EstimacionUso;
  tarjetas_credito_bm: { pct: number; lo: number; hi: number; wald_p: number };
  por_tarjeta_evento: { e: number; v: number; n: number }[];
  banca_desarrollo: {
    periodo: string;
    capt: number;
    cred: number;
    n2: number;
    n4: number;
    tarjetas: number;
    capt_bm: number | null;
    cred_bm: number | null;
  }[];
  portafolio: {
    mensual: { mes: string; tarjetas: number; transacciones: number; por_tarjeta: number }[];
    ultimo_mes: string;
    cajeros: number;
    cajeros_solo_retiros: number;
    tiene_tarjeta_credito: boolean;
    tiene_tpv: boolean;
  };
}

export interface ResultadoTema extends Intervalo {
  nombre: string;
  fuente: string;
  paso: string;
  log: boolean;
  unidad: string;
  att: number;
  media: number;
  wald_p: number | null;
  tratadas: number;
  controles: number;
  lectura: string;
  evento: PuntoEvento[];
}

export type Tema = "emprendimiento" | "empleo" | "violencia" | "politica" | "hogares";

export type Temas = Record<Tema, ResultadoTema[]> & {
  /** DENUE por distancia a la sucursal: % de la media (pct, lo, hi) y niveles por mil (att*). */
  denue: ({
    banda: string;
    wald_p: number;
    tratadas: number;
    att: number;
    att_lo: number;
    att_hi: number;
    implicados: number | null;
    pct_total: number | null;
  } & Intervalo)[];
};

export interface Covariables {
  /** Tabla 1 del trabajo final: tratados y controles de la muestra financiera en 2019T1. */
  descriptivas: {
    filas: { nombre: string; d: number; t: number; t_de: number; c: number; c_de: number; dif: number }[];
    tratadas: number;
    controles: number;
  };
  grupos: { grupo: string; unidades: number; privadas: number; poblacion: number; marginacion: number; banca: number }[];
  cohortes: { g: number; tratadas: number; controles: number; auc: number; fuera: number; bruta: number; ponderada: number; peor: string }[];
  emparejados: { tratadas: number; controles: number } & Intervalo;
}

export interface Datos {
  municipios: MunicipiosArchivo;
  panel: PanelArchivo;
  sucursales: SucursalesArchivo;
  efectos: Efecto[];
  robustez: Robustez;
  heterogeneidad: Heterogeneidad[];
  extensiones: Extension[];
  resumen: Resumen;
  uso: Uso;
  temas: Temas;
  covariables: Covariables;
}
