import type { ReactNode } from "react";

// Un hallazgo: un título corto, la cifra que lo resume, una o dos frases y, al pie, la fuente o la
// salvedad. La cifra va grande porque es lo primero que se lee. Se agrupan en <Hallazgos>.

interface HallazgoProps {
  titulo: string;
  /** cifra ya formateada; sin ella el hallazgo es solo texto */
  cifra?: string;
  /** qué mide la cifra */
  unidad?: string;
  nota?: ReactNode;
  /** nivel del título según la sección en la que va */
  nivel?: "h3" | "h4";
  children: ReactNode;
}

export function Hallazgo({ titulo, cifra, unidad, nota, nivel = "h3", children }: HallazgoProps) {
  const Titulo = nivel;
  return (
    <li className="hallazgo">
      <Titulo className="hallazgo__titulo">{titulo}</Titulo>
      {cifra && (
        <p className="hallazgo__cifra">
          <b>{cifra}</b>
          {unidad && <span>{unidad}</span>}
        </p>
      )}
      <p className="hallazgo__texto">{children}</p>
      {nota && <p className="hallazgo__nota">{nota}</p>}
    </li>
  );
}

interface HallazgosProps {
  /** columnas en pantalla ancha */
  columnas: 2 | 3;
  children: ReactNode;
}

export function Hallazgos({ columnas, children }: HallazgosProps) {
  return <ul className={`hallazgos hallazgos--${columnas}`}>{children}</ul>;
}
