import * as Plot from "@observablehq/plot";
import { useCallback, useMemo, useState } from "react";
import { Segmentado, Selector } from "../componentes/Controles";
import { AZUL, GRIS, Grafica, TINTA } from "../componentes/Grafica";
import { intervalo, num, p, pct } from "../lib/formato";
import { evento, filasDecisiones, intervalos } from "../lib/graficas";
import type { Datos, ResultadoTema, Tema } from "../lib/tipos";

const NOMBRES: Record<Tema, string> = {
  emprendimiento: "Emprendimiento",
  empleo: "Empleo e informalidad",
  violencia: "Violencia",
  politica: "Política",
  hogares: "Hogares",
};

const PASO: Record<string, string> = {
  trimestres: "Trimestres desde la primera sucursal",
  censos: "Censos desde la apertura (cada cinco años)",
  levantamientos: "Levantamientos desde la apertura (2015, 2020, 2025)",
  elecciones: "Elecciones desde la apertura",
  años: "Años desde la primera sucursal",
};

const buscar = (filas: ResultadoTema[], nombre: string) => filas.find((f) => f.nombre === nombre);

/** % de los establecimientos de más del DENUE que quedan en la localidad con sucursal o a menos de 3 km. */
const CERCANAS = ["sucursal propia", "0–1 km", "1–2 km", "2–3 km"];
const pctCerca = (denue: Datos["temas"]["denue"]) =>
  denue.filter((d) => CERCANAS.includes(d.banda)).reduce((a, d) => a + (d.pct_total ?? 0), 0);

/** Muestra de un resultado; sin controles, las tratadas se comparan entre sí por fecha de apertura. */
const muestra = (f: ResultadoTema) =>
  f.controles > 0
    ? `${num(f.tratadas)} tratados y ${num(f.controles)} controles`
    : `${num(f.tratadas)} con sucursal, comparadas por su fecha de apertura`;

/** Lectura de cada tema, con las cifras de los datos. */
function lectura(tema: Tema, datos: Datos): string {
  const t = datos.temas;
  switch (tema) {
    case "emprendimiento": {
      const propia = t.denue.find((d) => d.banda === "sucursal propia");
      const ue = buscar(t.emprendimiento, "Unidades económicas");
      const negocio = buscar(t.emprendimiento, "Hogares con negocio propio");
      const concentra =
        propia?.pct_total != null
          ? `, y el ${num(pctCerca(t.denue), 0)}% de los establecimientos de más está en la localidad con sucursal o a menos de 3 km`
          : "";
      return `Donde abre el banco, el padrón de negocios del DENUE sube ${pct(propia?.pct ?? NaN)}${concentra}. Si fuera el gasto de los programas, esperaríamos más comercio, más negocios donde viven más adultos mayores y un aumento que crece con el tiempo abierto, y ninguna de las tres cosas aparece. Tampoco lo ven los Censos Económicos (${pct(ue?.pct ?? NaN)} en unidades económicas) ni la Intercensal (${pct(negocio?.pct ?? NaN)} en hogares con negocio). Con la regla preregistrada no se distingue entre gasto y medición.`;
    }
    case "empleo": {
      const inf = buscar(t.empleo, "Ocupados en la informalidad");
      const imss = buscar(t.empleo, "Puestos de trabajo formales");
      if (!inf) return "";
      return `En la ENOE, la proporción de ocupados en la informalidad sube ${pct(inf.pct)} ${intervalo(inf.lo, inf.hi)}. Iría en la dirección de un banco que paga apoyos pero no financia negocios formales, aunque no alcanza para concluirlo: la ENOE solo cubre ${num(inf.tratadas)} municipios tratados contra ${num(inf.controles)} controles, la pre-prueba está al límite (p = ${p(inf.wald_p)}) y el resultado no sobrevive a la corrección por pruebas múltiples. Los puestos formales del IMSS cambian ${pct(imss?.pct ?? NaN)}, con un intervalo demasiado ancho para decidir.`;
    }
    case "violencia": {
      const anchos = t.violencia.map((f) => Math.max(Math.abs(f.lo), Math.abs(f.hi)));
      const negocio = buscar(t.violencia, "Robo a negocio");
      return `Antes de abrir, tratados y controles se movían igual, y después ningún delito cambia de forma clara. Los intervalos, eso sí, son anchos (cotas de ${num(Math.min(...anchos), 0)}% a ${num(Math.max(...anchos), 0)}%), así que no se pueden descartar efectos moderados. El robo a negocio baja ${pct(negocio?.pct ?? NaN)}, sin significancia estadística.`;
    }
    case "politica":
      return "Los municipios que abrieron ya votaban distinto que los controles antes de tener sucursal. Como la pre-prueba falla, nada de esto se puede atribuir al banco y queda como descriptivo.";
    case "hogares": {
      const prog = buscar(t.hogares, "Hogares que reciben programas");
      const luz = buscar(t.hogares, "Luz nocturna, por fecha de apertura");
      return `La proporción de hogares con programas sube ${pct(prog?.pct ?? NaN)}, pero ya subía antes de abrir y reprueba la pre-prueba. La luz nocturna no cambia. Contra localidades lejanas la pre-prueba falla, porque la luz evoluciona distinto según qué tan iluminado estaba cada lugar; entre localidades con sucursal, comparadas por su fecha de apertura, los previos son planos y el efecto es ${pct(luz?.pct ?? NaN)} ${intervalo(luz?.lo ?? NaN, luz?.hi ?? NaN)}. Con los impuestos municipales no se puede decidir.`;
    }
  }
}

export function Temas({ datos }: { datos: Datos }) {
  const [tema, setTema] = useState<Tema>("emprendimiento");
  const filas = datos.temas[tema];
  const [elegido, setElegido] = useState<string>(filas[0].nombre);
  const actual = buscar(filas, elegido) ?? filas[0];
  const cambiarTema = (t: Tema) => {
    setTema(t);
    setElegido(datos.temas[t][0].nombre);
  };
  const texto = useMemo(() => lectura(tema, datos), [tema, datos]);

  const opcionesForest = useCallback(
    (ancho: number) =>
      intervalos(
        filas.map((f) => ({
          etiqueta: `${f.nombre} (${f.fuente})`,
          pct: f.pct,
          lo: f.lo,
          hi: f.hi,
          hueco: f.lectura === "reprueba la pre-prueba",
          principal: f.nombre === actual.nombre,
          nota: `${f.lectura}; ${muestra(f)}`,
        })),
        { ancho, umbral: datos.resumen.sesoi, dominio: [-60, 60], margenIzq: 300 },
      ),
    [filas, actual, datos.resumen.sesoi],
  );

  const opcionesEvento = useCallback(
    (ancho: number) => {
      const base = evento(actual.evento, {
        ancho,
        etiquetaY: `${actual.nombre} (${actual.unidad})`,
        decimales: 3,
      });
      return { ...base, x: { ...(base.x as object), label: PASO[actual.paso] ?? "Periodos desde la apertura", ticks: actual.evento.length > 8 ? 8 : actual.evento.map((d) => d.e) } };
    },
    [actual],
  );

  const opcionesDenue = useCallback(
    (ancho: number): Plot.PlotOptions => {
      const d = datos.temas.denue.map((x) => ({
        ...x,
        nombre: x.banda === "sucursal propia" ? "Con sucursal" : x.banda,
      }));
      return {
        width: ancho,
        height: 240,
        marginLeft: 44,
        // En pantallas angostas las bandas no caben completas: el título del eje ya dice "km".
        x: {
          label: "Vecinas sin sucursal, km a la sucursal →",
          domain: d.map((x) => x.nombre),
          padding: 0.5,
          tickFormat: (n: string) => (ancho >= 520 ? n : n === "Con sucursal" ? "Propia" : n.replace(" km", "")),
        },
        y: { label: "Establecimientos de más por mil habitantes", labelAnchor: "top", grid: true },
        marks: [
          Plot.ruleY([0], { stroke: GRIS, strokeDasharray: "4 3" }),
          Plot.ruleX(d, { x: "nombre", y1: "att_lo", y2: "att_hi", stroke: TINTA, strokeWidth: 1.5 }),
          Plot.dot(d, {
            x: "nombre",
            y: "att",
            r: 5,
            fill: (x) => (x.wald_p < 0.05 ? "#ffffff" : AZUL),
            stroke: AZUL,
            strokeWidth: 1.5,
            tip: true,
            title: (x) =>
              `${x.nombre}\n${num(x.att, 2)} por mil (${pct(x.pct)} de su media)` +
              (x.implicados != null ? `\n≈ ${num(x.implicados)} establecimientos` : "") +
              `\npre-prueba p = ${p(x.wald_p)}`,
          }),
        ],
      };
    },
    [datos],
  );

  const opcionesDecisiones = useCallback(
    (ancho: number) =>
      intervalos(filasDecisiones(datos.robustez.decisiones.denue), {
        ancho,
        umbral: datos.resumen.sesoi,
        dominio: [-5, 20],
        margenIzq: 290,
      }),
    [datos],
  );

  const decisionesDenue = datos.robustez.decisiones.denue;
  const minimoDenue = decisionesDenue.reduce((a, b) => (b.pct < a.pct ? b : a));

  return (
    <section className="seccion" id="temas" aria-labelledby="titulo-temas">
      <header>
        <h2 id="titulo-temas">Más allá de la banca</h2>
        <p>
          Las mismas aperturas, ahora contra emprendimiento, empleo, delitos, votos y hogares. Cada
          fuente tiene su propio calendario y su propia muestra, y cada lectura toma en cuenta la
          pre-prueba y qué tan ancho es el intervalo.
        </p>
      </header>

      <div className="controles">
        <Segmentado
          etiqueta="Tema"
          valor={tema}
          onCambio={cambiarTema}
          opciones={(Object.keys(NOMBRES) as Tema[]).map((t) => ({ valor: t, texto: NOMBRES[t] }))}
        />
      </div>

      <p className="veredicto" style={{ fontSize: "1.12rem" }}>{texto}</p>

      <div className="explorar" style={{ marginTop: "1.5rem" }}>
        <figure>
          <Grafica opciones={opcionesForest} descripcion={`Efectos en ${NOMBRES[tema]}`} />
          <figcaption>
            % de la media previa, IC al 90%; franja de ±{num(datos.resumen.sesoi)}%. Huecos: reprueban la
            pre-prueba. En azul, el resultado elegido. Eje recortado a ±60%.
          </figcaption>
        </figure>
        <figure>
          <Selector etiqueta="Ver en el tiempo" valor={actual.nombre} onCambio={setElegido}>
            {filas.map((f) => (
              <option key={f.nombre} value={f.nombre}>
                {f.nombre}
              </option>
            ))}
          </Selector>
          <div className="cifras" style={{ marginTop: "0.8rem" }}>
            <span>
              <b>{pct(actual.pct)}</b> {intervalo(actual.lo, actual.hi)}
            </span>
            <span>
              Pre-prueba <b>p = {p(actual.wald_p)}</b>
            </span>
            <span>{actual.lectura}</span>
          </div>
          {actual.evento.length > 0 ? (
            <Grafica opciones={opcionesEvento} descripcion={`Estudio de evento de ${actual.nombre}`} />
          ) : (
            <p className="vacio">Sin estudio de evento para este resultado.</p>
          )}
          <figcaption>Callaway y Sant'Anna; bandas simultáneas al 95%. Fuente: {actual.fuente}.</figcaption>
        </figure>
      </div>

      {tema === "emprendimiento" && (
        <>
          <figure style={{ marginTop: "2.5rem" }}>
            <h3>El aumento está cerca de la sucursal</h3>
            <p className="nota" style={{ marginBottom: "0.6rem" }}>
              Establecimientos del DENUE de más por mil habitantes en la actualización censal de 2024,
              según la distancia a la sucursal, con IC al 90%. En porcentaje, las vecinas cercanas suben
              casi lo mismo porque parten de muchos menos establecimientos. Contados uno por uno, el{" "}
              {num(pctCerca(datos.temas.denue), 0)}% del aumento está en la localidad con sucursal o a
              menos de 3 km; más lejos no se distingue de cero. Huecos: reprueban la pre-prueba.
            </p>
            <Grafica opciones={opcionesDenue} descripcion="Efecto en el DENUE por distancia a la sucursal" />
          </figure>
          <figure style={{ marginTop: "2.5rem" }}>
            <h3>El aumento con otras decisiones</h3>
            <p className="nota" style={{ marginBottom: "0.6rem" }}>
              Si se cambia una decisión a la vez, el aumento se queda cerca de{" "}
              {pct(decisionesDenue[0].pct)} en casi todos los casos. Baja a {pct(minimoDenue.pct)} cuando
              la comparación incluye localidades cercanas a una sucursal, que también suben. Huecos:
              reprueban la pre-prueba.
            </p>
            <Grafica opciones={opcionesDecisiones} descripcion="Efecto en el DENUE cambiando una decisión a la vez" />
          </figure>
        </>
      )}
    </section>
  );
}
