import { useState } from "react";
import { KapiuaraAutocomplete } from "../../src/components/inputs/KapiuaraAutocomplete";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const CARRERAS = [
  "Arquitectura",
  "Contador Público",
  "Derecho",
  "Ingeniería en Informática",
  "Ingeniería en Sistemas",
  "Licenciatura en Administración",
  "Licenciatura en Psicología",
  "Medicina",
  "Odontología"
];

type Alumno = { id: number; nombre: string; carrera: string };
const ALUMNOS: Alumno[] = [
  { id: 1, nombre: "Ana Pereira", carrera: "Arquitectura" },
  { id: 2, nombre: "Andrés Silva", carrera: "Medicina" },
  { id: 3, nombre: "Beatriz Núñez", carrera: "Derecho" },
  { id: 4, nombre: "Bruno Acosta", carrera: "Ingeniería en Sistemas" },
  { id: 5, nombre: "Camila Rodríguez", carrera: "Odontología" },
  { id: 6, nombre: "Diego Fernández", carrera: "Contador Público" }
];

/** Fake backend: resolves after ~600ms so the loading state is visible. */
const buscarAlumnos = (query: string): Promise<Alumno[]> =>
  new Promise((resolve) => {
    setTimeout(() => {
      const q = query.toLowerCase();
      resolve(ALUMNOS.filter((a) => a.nombre.toLowerCase().includes(q)));
    }, 600);
  });

export const AutocompleteDemo = () => {
  const [carrera, setCarrera] = useState("");
  const [elegida, setElegida] = useState<string | null>(null);
  const [alumno, setAlumno] = useState("");
  const [alumnoElegido, setAlumnoElegido] = useState<Alumno | null>(null);

  return (
    <DemoPage
      title="Autocompletado"
      subtitle="Texto libre con sugerencias navegables con teclado: opciones locales o carga asíncrona."
    >
      <DemoCard title="Opciones locales (síncrono)">
        <KapiuaraAutocomplete
          label="Carrera"
          placeholder="Escribí para buscar una carrera…"
          help="Usá las flechas para moverte, Enter para elegir y Esc para cerrar."
          value={carrera}
          onChange={(text) => {
            setCarrera(text);
            setElegida(null);
          }}
          options={CARRERAS}
          onSelect={setElegida}
        />
        <p className="kapiuara-pagehead__sub">
          {elegida ? `Elegiste: ${elegida}` : "Todavía no elegiste ninguna sugerencia."}
        </p>
      </DemoCard>

      <DemoCard title="Carga asíncrona (con espera simulada)">
        <KapiuaraAutocomplete<Alumno>
          label="Alumno"
          placeholder="Buscar alumno por nombre…"
          help="Las búsquedas esperan 250 ms desde la última tecla y tardan unos 600 ms en responder."
          value={alumno}
          onChange={(text) => {
            setAlumno(text);
            setAlumnoElegido(null);
          }}
          loadOptions={buscarAlumnos}
          getLabel={(a) => a.nombre}
          getKey={(a) => a.id}
          minChars={1}
          onSelect={setAlumnoElegido}
          renderOption={(a) => (
            <>
              <div>{a.nombre}</div>
              <div className="kapiuara-pagehead__sub">{a.carrera}</div>
            </>
          )}
        />
        <p className="kapiuara-pagehead__sub">
          {alumnoElegido
            ? `Elegiste: ${alumnoElegido.nombre} (${alumnoElegido.carrera})`
            : "Todavía no elegiste ningún alumno."}
        </p>
      </DemoCard>
    </DemoPage>
  );
};

export default AutocompleteDemo;
