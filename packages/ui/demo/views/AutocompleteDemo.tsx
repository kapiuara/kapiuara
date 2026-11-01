import { useState } from "react";
import { KapiAutocomplete } from "../../src/components/inputs/KapiAutocomplete";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const ESPECIALIDADES = [
  "Arquitectura",
  "Administración",
  "Legales",
  "Tecnología de la Información",
  "Tecnología de Sistemas",
  "Especialización en Administración",
  "Especialización en Atención",
  "Operaciones",
  "Odontología"
];

type Participante = { id: number; nombre: string; especialidad: string };
const PARTICIPANTES: Participante[] = [
  { id: 1, nombre: "Ana Pereira", especialidad: "Arquitectura" },
  { id: 2, nombre: "Andrés Silva", especialidad: "Operaciones" },
  { id: 3, nombre: "Beatriz Núñez", especialidad: "Legales" },
  { id: 4, nombre: "Bruno Acosta", especialidad: "Tecnología de Sistemas" },
  { id: 5, nombre: "Camila Rodríguez", especialidad: "Odontología" },
  { id: 6, nombre: "Diego Fernández", especialidad: "Administración" }
];

/** Fake backend: resolves after ~600ms so the loading state is visible. */
const buscarParticipantes = (query: string): Promise<Participante[]> =>
  new Promise((resolve) => {
    setTimeout(() => {
      const q = query.toLowerCase();
      resolve(PARTICIPANTES.filter((a) => a.nombre.toLowerCase().includes(q)));
    }, 600);
  });

export const AutocompleteDemo = () => {
  const [especialidad, setEspecialidad] = useState("");
  const [elegida, setElegida] = useState<string | null>(null);
  const [participante, setParticipante] = useState("");
  const [participanteElegido, setParticipanteElegido] = useState<Participante | null>(null);

  return (
    <DemoPage
      title="Autocompletado"
      subtitle="Texto libre con sugerencias navegables con teclado: opciones locales o carga asíncrona."
    >
      <DemoCard title="Opciones locales (síncrono)">
        <KapiAutocomplete
          label="Especialidad"
          placeholder="Escribí para buscar una especialidad…"
          help="Usá las flechas para moverte, Enter para elegir y Esc para cerrar."
          value={especialidad}
          onChange={(text) => {
            setEspecialidad(text);
            setElegida(null);
          }}
          options={ESPECIALIDADES}
          onSelect={setElegida}
        />
        <p className="kapi-pagehead__sub">
          {elegida ? `Elegiste: ${elegida}` : "Todavía no elegiste ninguna sugerencia."}
        </p>
      </DemoCard>

      <DemoCard title="Carga asíncrona (con espera simulada)">
        <KapiAutocomplete<Participante>
          label="Participante"
          placeholder="Buscar participante por nombre…"
          help="Las búsquedas esperan 250 ms desde la última tecla y tardan unos 600 ms en responder."
          value={participante}
          onChange={(text) => {
            setParticipante(text);
            setParticipanteElegido(null);
          }}
          loadOptions={buscarParticipantes}
          getLabel={(a) => a.nombre}
          getKey={(a) => a.id}
          minChars={1}
          onSelect={setParticipanteElegido}
          renderOption={(a) => (
            <>
              <div>{a.nombre}</div>
              <div className="kapi-pagehead__sub">{a.especialidad}</div>
            </>
          )}
        />
        <p className="kapi-pagehead__sub">
          {participanteElegido
            ? `Elegiste: ${participanteElegido.nombre} (${participanteElegido.especialidad})`
            : "Todavía no elegiste ningún participante."}
        </p>
      </DemoCard>
    </DemoPage>
  );
};

export default AutocompleteDemo;
