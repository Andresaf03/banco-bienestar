import * as Plot from "@observablehq/plot";
import { useCallback, useState } from "react";
import { Segmentado } from "../componentes/Controles";
import { Hallazgo, Hallazgos } from "../componentes/Hallazgo";
import { AZUL, GRIS, Grafica, LINEA, TINTA } from "../componentes/Grafica";
import { num, p, pct } from "../lib/formato";
import { evento } from "../lib/graficas";
import type { Datos } from "../lib/tipos";

type Serie = "capt_total_bd_pc" | "cred_total_bd_pc" | "tarjetas_debito_bd_pc";

const SERIES: Record<Serie, string> = {
  capt_total_bd_pc: "Cuentas",
  tarjetas_debito_bd_pc: "Tarjetas de débito",
  cred_total_bd_pc: "Créditos",
};

/** Grupos de la gráfica de acceso: color de la línea y desplazamiento vertical de su etiqueta. */
const GRUPOS_ACCESO: Record<string, { color: string; dy: number }> = {
  Nacional: { color: TINTA, dy: 7 },
  "Marginación muy baja": { color: GRIS, dy: -7 },
  "Marginación muy alta": { color: AZUL, dy: 0 },
};

/** "2025Q4" → índice de trimestre (2019T1 = 1). */
function indice(periodo: string): number {
  return (Number(periodo.slice(0, 4)) - 2019) * 4 + Number(periodo.slice(-1));
}

export function Uso({ datos }: { datos: Datos }) {
  const [serie, setSerie] = useState<Serie>("cred_total_bd_pc");
  const { estimaciones, banca_desarrollo, portafolio, tarjetas_credito_bm } = datos.uso;
  const capt = estimaciones.capt_total_bd_pc;
  const cred = estimaciones.cred_total_bd_pc;
  const tarj = estimaciones.tarjetas_debito_bd_pc;
  const ultimo = banca_desarrollo[banca_desarrollo.length - 1];
  const porCien = (100 * ultimo.cred) / ultimo.capt;
  const porCienBm = ultimo.cred_bm && ultimo.capt_bm ? (100 * ultimo.cred_bm) / ultimo.capt_bm : NaN;
  const ultimoMes = portafolio.mensual[portafolio.mensual.length - 1];
  const promedioMes =
    portafolio.mensual.slice(-12).reduce((a, m) => a + m.por_tarjeta, 0) / Math.min(12, portafolio.mensual.length);
  const elegida = estimaciones[serie];
  const plazo = estimaciones.capt_plazo_bd_pc;
  const transacciones = estimaciones.transacciones_cajeros_bd_pc;
  const acceso = datos.uso.acceso;
  const nacional = (corte: string) =>
    acceso?.serie.find((s) => s.grupo === "Nacional" && s.cota === "central" && s.corte === corte);
  const antes = nacional("2019T1");
  const despues = nacional("2024T4");
  const muyAlta = (corte: string) =>
    acceso?.serie.find((s) => s.grupo === "Marginación muy alta" && s.cota === "central" && s.corte === corte);

  const opcionesAcceso = useCallback(
    (ancho: number): Plot.PlotOptions => {
      const filas = (acceso?.serie ?? []).filter((s) => s.cota === "central" && s.grupo in GRUPOS_ACCESO);
      const color = (d: { grupo: string }) => GRUPOS_ACCESO[d.grupo].color;
      return {
        width: ancho,
        height: 250,
        marginLeft: 44,
        marginRight: 150,
        // En pantallas angostas los trimestres no caben: basta el año.
        x: {
          label: null,
          domain: ["2019T1", "2021T4", "2022T4", "2023T4", "2024T4"],
          padding: 0.3,
          tickFormat: (c: string) => (ancho < 520 ? c.slice(0, 4) : c),
        },
        y: { label: "% de los adultos de 65+ a 10 km o menos", labelAnchor: "top", grid: true, domain: [0, 100] },
        marks: [
          Plot.lineY(filas, { x: "corte", y: "pct10", z: "grupo", stroke: color, strokeWidth: 2 }),
          Plot.dot(filas, { x: "corte", y: "pct10", r: 2.5, fill: color, tip: true, title: (d) => `${d.grupo}, ${d.corte}\n${num(d.pct10, 0)}% a 10 km o menos\n${num(d.km, 1)} km en promedio` }),
          // Nacional y marginación muy baja terminan casi en el mismo punto: cada etiqueta lleva su desplazamiento.
          ...Object.entries(GRUPOS_ACCESO).map(([grupo, { dy }]) =>
            Plot.text(filas.filter((f) => f.grupo === grupo), Plot.selectLast({ x: "corte", y: "pct10", text: "grupo", dx: 6, dy, textAnchor: "start", fill: TINTA })),
          ),
        ],
      };
    },
    [acceso],
  );

  const opcionesEvento = useCallback(
    (ancho: number) =>
      evento(
        elegida.evento.filter((x) => x.e >= -6 && x.e <= 8),
        { ancho, etiquetaY: `${SERIES[serie]} por 10 mil adultos`, decimales: serie === "cred_total_bd_pc" ? 1 : 0 },
      ),
    [elegida, serie],
  );

  const opcionesProporcion = useCallback(
    (ancho: number): Plot.PlotOptions => {
      const filas = banca_desarrollo.flatMap((f) => [
        { t: indice(f.periodo), quien: "Banco del Bienestar", v: (100 * f.cred) / f.capt },
        ...(f.cred_bm && f.capt_bm ? [{ t: indice(f.periodo), quien: "Banca múltiple", v: (100 * f.cred_bm) / f.capt_bm }] : []),
      ]);
      return {
        width: ancho,
        height: 250,
        marginLeft: 44,
        marginRight: 120,
        x: { label: null, ticks: [16, 20, 24, 28], tickFormat: (t: number) => `${2019 + Math.floor((t - 1) / 4)}T${((t - 1) % 4) + 1}` },
        y: { label: "Créditos por cada 100 cuentas", labelAnchor: "top", grid: true, domain: [0, 70] },
        marks: [
          Plot.ruleY([0], { stroke: LINEA }),
          Plot.lineY(filas, { x: "t", y: "v", z: "quien", stroke: (d) => (d.quien === "Banca múltiple" ? GRIS : AZUL), strokeWidth: 2 }),
          Plot.text(filas, Plot.selectLast({ x: "t", y: "v", z: "quien", text: (d) => `${d.quien}: ${num(d.v, 1)}`, dx: 6, textAnchor: "start", fill: TINTA })),
          Plot.dot(filas, { x: "t", y: "v", r: 2.5, fill: (d) => (d.quien === "Banca múltiple" ? GRIS : AZUL), tip: true, title: (d) => `${d.quien}\n${num(d.v, 1)} créditos por cada 100 cuentas` }),
        ],
      };
    },
    [banca_desarrollo],
  );

  const opcionesMensual = useCallback(
    (ancho: number): Plot.PlotOptions => {
      const filas = portafolio.mensual.map((m) => ({
        fecha: new Date(Number(m.mes.slice(0, 4)), Number(m.mes.slice(4)) - 1, 1),
        v: m.por_tarjeta,
      }));
      return {
        width: ancho,
        height: 220,
        marginLeft: 44,
        x: { label: null, type: "utc" },
        y: { label: "Transacciones por tarjeta al mes", labelAnchor: "top", grid: true, zero: true },
        marks: [
          Plot.areaY(filas, { x: "fecha", y: "v", fill: AZUL, fillOpacity: 0.1 }),
          Plot.lineY(filas, { x: "fecha", y: "v", stroke: AZUL, strokeWidth: 1.6, tip: true, title: (d) => `${d.fecha.getFullYear()}-${String(d.fecha.getMonth() + 1).padStart(2, "0")}: ${num(d.v, 2)}` }),
        ],
      };
    },
    [portafolio],
  );

  const ma2019 = muyAlta("2019T1");
  const ma2024 = muyAlta("2024T4");
  const cajeros =
    portafolio.cajeros_solo_retiros === portafolio.cajeros
      ? `Sus ${num(portafolio.cajeros)} cajeros solo sirven para retirar`
      : `De sus ${num(portafolio.cajeros)} cajeros, ${num(portafolio.cajeros_solo_retiros)} solo sirven para retirar`;
  const sinPagos =
    !portafolio.tiene_tarjeta_credito && !portafolio.tiene_tpv
      ? ", y el banco no emite tarjetas de crédito ni tiene terminales para cobrar con tarjeta"
      : "";

  return (
    <section className="seccion" id="uso" aria-labelledby="titulo-uso">
      <header>
        <h2 id="titulo-uso">¿Se usan las cuentas?</h2>
        <p>
          Las cuentas que abre el banco sirven sobre todo para cobrar los programas. Casi ninguna trae
          crédito y no se ven pagos con sus tarjetas.
        </p>
      </header>

      {acceso && antes && despues && (
        <>
          <h3 className="subtitulo" style={{ marginTop: 0 }}>
            El cobro quedó más cerca
          </h3>
          <Hallazgos columnas={3}>
            <Hallazgo
              nivel="h4"
              titulo="Adultos mayores"
              cifra={`${num(despues.km, 1)} km`}
              unidad="a la sucursal del banco más cercana, en promedio"
              nota="Censo 2020 y fechas de apertura de la CNBV. Solo cuenta sucursales del banco."
            >
              En 2019 eran {num(antes.km, 1)} km. A 10 km o menos vive el {num(despues.pct10, 0)}%, contra el{" "}
              {num(antes.pct10, 0)}% de entonces
              {ma2019 && ma2024
                ? `; en los municipios de marginación muy alta, de ${num(ma2019.pct10, 0)}% a ${num(ma2024.pct10, 0)}%`
                : ""}
              .
            </Hallazgo>
            <Hallazgo
              nivel="h4"
              titulo="Cuenta para cobrar"
              cifra={`${num(acceso.enif["2024"].cuenta, 0)}%`}
              unidad="de quienes reciben apoyos tienen cuenta para cobrarlos"
              nota="ENIF 2021 y 2024; Portafolio de la CNBV y padrón de Bienestar, 2026."
            >
              En 2021 era el {num(acceso.enif["2021"].cuenta, 0)}%. Donde hay sucursal se registran{" "}
              {num(acceso.cobro.tratado, 1)} retiros en cajeros del banco por beneficiario y bimestre;
              donde no la hay, {num(acceso.cobro.sin_sucursal, 2)}.
            </Hallazgo>
            <Hallazgo
              nivel="h4"
              titulo="¿Más programas?"
              cifra="?"
              unidad="no se puede medir con datos públicos"
              nota="Descriptivo, condicional en covariables y estado."
            >
              El padrón por municipio y periodo solo se publica como listas de personas, así que no hay
              un antes con qué comparar. En la foto de 2026, los municipios con sucursal nueva tienen{" "}
              {num(acceso.foto.benef, 1)} beneficiarios más por cada 100 habitantes que los que no
              abrieron, pero eso también puede venir de dónde decidió abrir el banco.
            </Hallazgo>
          </Hallazgos>
        </>
      )}

      <h3 className="subtitulo" style={{ marginTop: "3.5rem" }}>
        Las cuentas casi no traen crédito
      </h3>
      <Hallazgos columnas={3}>
        <Hallazgo
          nivel="h4"
          titulo="Donde abre"
          cifra={`+${num(capt.att)}`}
          unidad="cuentas por cada 10 mil adultos"
          nota={`Exploratorio: Callaway y Sant'Anna con ${num(capt.tratadas)} municipios que abren en 2023–2025 contra ${num(capt.controles)} controles, sin tendencia previa (p = ${p(capt.wald_p)}, ${p(tarj.wald_p)} y ${p(cred.wald_p)}).`}
        >
          Llegan también +{num(tarj.att)} tarjetas de débito, pero solo +{num(cred.att, 1)} créditos
          {plazo ? <> y +{num(plazo.att, 1)} depósitos a plazo</> : null}.
          {transacciones ? <> Sus cajeros registran {num(transacciones.att)} transacciones más por trimestre.</> : null}
        </Hallazgo>
        <Hallazgo
          nivel="h4"
          titulo="En todo el país"
          cifra={num(porCien, 1)}
          unidad="créditos del banco por cada 100 cuentas"
          nota={`Contratos de la banca de desarrollo en la CNBV, ${ultimo.periodo.replace("Q", "T")}, sin los municipios con Banjército.`}
        >
          En la banca múltiple de los mismos municipios son {num(porCienBm, 0)}.
        </Hallazgo>
        <Hallazgo
          nivel="h4"
          titulo="Sus tarjetas"
          cifra={num(datos.resumen.transacciones_por_tarjeta, 1)}
          unidad="usos por trimestre en los cajeros del banco, donde abre"
          nota={`Portafolio de la CNBV, hasta ${ultimoMes.mes.slice(0, 4)}-${ultimoMes.mes.slice(4)}.`}
        >
          Una vez cada dos meses, al ritmo del pago de los programas. {cajeros}
          {sinPagos}.
        </Hallazgo>
      </Hallazgos>

      <div className="rejilla" style={{ marginTop: "3.5rem" }}>
        {acceso && (
          <figure>
            <h3>Adultos mayores cerca de una sucursal</h3>
            <p className="nota">Adultos de 65 años o más que viven a 10 km o menos de una sucursal del banco.</p>
            <Grafica opciones={opcionesAcceso} descripcion="Adultos de 65 y más a 10 km o menos de una sucursal del banco" />
            <figcaption>
              Descriptivo. Cuando un municipio tiene varias sucursales, se supone que abrieron de la
              localidad más poblada a la menos poblada, conforme sube el conteo de la CNBV.
            </figcaption>
          </figure>
        )}
        <figure>
          <h3>Créditos por cada 100 cuentas</h3>
          <p className="nota">Contratos de crédito por cada 100 contratos de captación: el banco contra la banca múltiple.</p>
          <Grafica opciones={opcionesProporcion} descripcion="Créditos por cada 100 cuentas, banco contra banca múltiple" />
        </figure>
        <figure>
          <h3>Lo que pasa al abrir</h3>
          <div className="controles" style={{ marginBottom: "0.6rem" }}>
            <Segmentado
              etiqueta="Resultado"
              valor={serie}
              onCambio={setSerie}
              opciones={(Object.keys(SERIES) as Serie[]).map((s) => ({ valor: s, texto: SERIES[s] }))}
            />
          </div>
          <Grafica opciones={opcionesEvento} descripcion={`Estudio de evento de ${SERIES[serie]} del banco`} />
          <figcaption>
            Banca de desarrollo sin los municipios con Banjército, 2022T4–2025T4, con bandas simultáneas
            al 95%. Efecto de {num(elegida.att, serie === "cred_total_bd_pc" ? 1 : 0)} (ee{" "}
            {num(elegida.ee, serie === "cred_total_bd_pc" ? 1 : 0)}).
          </figcaption>
        </figure>
        <figure>
          <h3>Uso de las tarjetas en todo el país</h3>
          <p className="nota">
            Transacciones al mes en los cajeros del banco entre todas sus tarjetas. Cuenta también las
            que se cobran en ventanilla o en otros cajeros, y por eso sale más bajo que donde abre: en
            el último año, {num(promedioMes, 2)} al mes en promedio.
          </p>
          <Grafica opciones={opcionesMensual} descripcion="Transacciones por tarjeta al mes" />
        </figure>
      </div>

      <div className="rejilla" style={{ marginTop: "3rem", alignItems: "start" }}>
        <div>
          <h3>¿Y la banca privada?</h3>
          <p className="prosa" style={{ marginTop: "0.4rem" }}>
            Las tarjetas de crédito de la banca múltiple tampoco cambian: {pct(tarjetas_credito_bm.pct)},
            con un intervalo de {pct(tarjetas_credito_bm.lo)} a {pct(tarjetas_credito_bm.hi)}.
            Tener cuenta en el banco no se tradujo en más crédito privado.
          </p>
        </div>
        <div className="recomendacion">
          <h3>Lectura</h3>
          <p>
            El banco cumple como pagador de programas. Como banco casi no se usa, porque presta muy
            poco y sus tarjetas sirven para retirar el apoyo.
          </p>
        </div>
      </div>
      <p className="nota" style={{ marginTop: "1.5rem" }}>
        En 2025T2 la CNBV reclasificó las cuentas del banco del nivel 4 al nivel 2 (cuentas de bajo
        monto); en {ultimo.periodo.replace("Q", "T")}, el {num((100 * ultimo.n2) / ultimo.capt, 0)}% son de
        nivel 2. Los saldos, las cuentas activas y el crédito por sucursal no son públicos; habría que
        pedírselos al banco.
      </p>
    </section>
  );
}
