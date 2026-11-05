import { useState, type SubmitEvent } from "react";
import { Search } from "lucide-react";
import { KapiButton, KapiInput } from "@kapiuara/ui";
import { formatIsoDay } from "../../isoDate";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import { enlaceInterno } from "./acciones";
import { TIPOS, citaCorta, ejemplosDeBusqueda, paramBusqueda, ultimasPublicadas } from "./compendioLogic";
import { POLITICAS } from "./mock";
import { DIGESTO_SECTIONS, hrefBuscador, hrefPolitica } from "./routes";
import "./compendio.css";

/** Pantalla «Compendio · portada»: el punto de partida, antes de buscar. */
export const InicioView = ({ ctx }: { ctx: ScreenCtx }) => {
  const [texto, setTexto] = useState("");
  const ultimas = ultimasPublicadas(POLITICAS);
  const ejemplos = ejemplosDeBusqueda(POLITICAS);

  const irABuscador = (param: string) => ctx.go(SCREEN_GROUP, DIGESTO_SECTIONS.buscador, param);

  const enviar = (e: SubmitEvent) => {
    e.preventDefault();
    // Una caja vacía no busca nada: lleva al buscador con el listado completo.
    irABuscador(paramBusqueda({ q: texto }));
  };

  return (
    <div className="dg dg-home">
      <header className="dg-home__hero">
        <h1 className="dg-home__title">Compendio normativo</h1>
        <p className="dg-home__sub">Compilación, vigencia y búsqueda de normativa</p>
      </header>

      <form className="dg-home__search" role="search" onSubmit={enviar}>
        <KapiInput
          size="lg"
          startIcon={<Search size={20} strokeWidth={2} />}
          placeholder="Buscar por tema, número o texto"
          aria-label="Buscar políticas"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          suffix={
            <KapiButton type="submit" tone="primary">
              Buscar
            </KapiButton>
          }
        />
      </form>

      <p className="dg-home__examples">
        Por ejemplo:{" "}
        {ejemplos.map((ej, i) => {
          const param = paramBusqueda({ q: ej });
          return (
            <span key={ej}>
              {i > 0 && " · "}
              <a
                className="dg-result__link"
                href={hrefBuscador(param)}
                onClick={enlaceInterno(() => irABuscador(param))}
              >
                {ej}
              </a>
            </span>
          );
        })}
      </p>

      <nav aria-label="Tipos de política">
        <ul className="dg-home__chips">
          {TIPOS.map((t) => {
            const param = paramBusqueda({ tipo: t });
            return (
              <li key={t}>
                <a
                  className="dg-chip"
                  href={hrefBuscador(param)}
                  onClick={enlaceInterno(() => irABuscador(param))}
                >
                  {t}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <section className="dg-home__latest" aria-labelledby="dg-home-ultimas">
        <h2 className="dg-home__h2" id="dg-home-ultimas">
          Últimas publicadas
        </h2>
        {ultimas.length === 0 ? (
          <p className="dg-home__empty">Todavía no hay políticas publicadas.</p>
        ) : (
          <ul className="dg-home__list">
            {ultimas.map((n) => (
              <li key={n.id} className="dg-home__row">
                <code className="dg-cita dg-home__cita">{citaCorta(n)}</code>
                <a
                  className="dg-result__link dg-home__titulo"
                  href={hrefPolitica(n.id)}
                  onClick={enlaceInterno(() => ctx.go(SCREEN_GROUP, DIGESTO_SECTIONS.política, n.id))}
                >
                  {n.titulo}
                </a>
                <span className="dg-meta dg-home__fecha">{formatIsoDay(n.publicada)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
