import { useState } from "react";
import { KapiEventCalendar, type KapiCalendarEvent } from "../../src/components/data/KapiEventCalendar";
import { kapiToast } from "../../src/components/feedback/toastStore";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/* Fechas fijas a propósito: la regresión visual fotografía esta pantalla, así que nada de
   `Date.now()` ni azar. El mes es enero de 2026, que es el reloj fijo de la suite, para que la
   marca de «hoy» salga en la foto en vez de no aparecer nunca. */
const MES = new Date(2026, 0, 1);

const d = (dia: number) => new Date(2026, 0, dia);

const EVENTOS: KapiCalendarEvent[] = [
  { id: "a", title: "Cierre de inscripciones", start: d(8), slot: 1, detail: "Hasta las 18:00" },
  { id: "b", title: "Capacitación interna", start: d(12), end: d(16), slot: 2, detail: "Cinco días" },
  { id: "c", title: "Revisión de expedientes", start: d(15), slot: 3 },
  { id: "d", title: "Reunión de equipo", start: d(15), slot: 4, detail: "Sala 204" },
  { id: "e", title: "Auditoría", start: d(15), slot: 5 },
  { id: "f", title: "Corte de sistema", start: d(15), slot: 6, detail: "Ventana de mantenimiento" },
  { id: "g", title: "Entrega de informes", start: d(22), end: d(23), slot: 7 },
  { id: "h", title: "Balance mensual", start: d(29), slot: 8 },
  { id: "i", title: "Arranque de período", start: new Date(2025, 11, 29), end: d(2), slot: 2 }
];

export const EventCalendarDemo = () => {
  const [mes, setMes] = useState<Date>(MES);

  return (
    <DemoPage
      title="Calendario de eventos"
      subtitle="KapiEventCalendar: un mes con lo que pasa cada día, y la misma información en lista."
    >
      <DemoCard title="El mes, con eventos de uno y de varios días">
        <p className="kapi-muted chd-note">
          <code className="kapi-code">end</code> es <b>inclusivo</b>: un evento del 12 al 16 ocupa esos cinco
          días. La mayoría de las librerías de calendario usan un fin exclusivo y el precio lo paga cada
          llamador, sumándole un día al rango antes de dibujarlo.
        </p>
        <KapiEventCalendar
          events={EVENTOS}
          month={mes}
          onMonthChange={setMes}
          onEventClick={(e) => kapiToast.info(e.detail ? `${e.title} · ${e.detail}` : e.title)}
          onDateClick={(d) => kapiToast.info(`Crear algo el ${d.toLocaleDateString("es")}`)}
        />
      </DemoCard>

      <DemoCard title="Cuando no entran: «+N más»">
        <p className="kapi-muted chd-note">
          El 15 tiene <b>cinco</b> eventos —cuatro propios más la capacitación del 12 al 16, que también lo
          ocupa— y la celda admite dos. Se muestra <code className="kapi-code">max − 1</code> y el cartel dice{" "}
          <b>+4</b>, no <code className="kapi-code">max</code> y «+3»: mostrar el máximo obligaría a abrir el
          popover para ver un evento que entraba justo en el lugar que ocupa el cartel. El tope se cambia con{" "}
          <code className="kapi-code">maxPerDay</code>, pero por encima de tres la fila crece tanto que el mes
          deja de verse de un vistazo, que es para lo que existe la vista de mes.
        </p>
      </DemoCard>

      <DemoCard title="La lista no es un extra">
        <p className="kapi-muted chd-note">
          En un mes cargado una celda con «+3 más» esconde más de lo que muestra, y en celular la grilla de
          siete columnas deja de leerse. La lista es el mismo dato en una forma que siempre entra, y es la que
          recorre un lector de pantalla.
        </p>
        <KapiEventCalendar events={EVENTOS} month={MES} defaultView="list" />
      </DemoCard>

      <DemoCard title="El año, para ver dónde hay carga">
        <p className="kapi-muted chd-note">
          Doce mini-meses con los días que tienen algo, pintados con el color de su tipo. No está para leer
          QUÉ pasa —a ese tamaño no entra un título— sino DÓNDE: en qué semanas se amontona el trabajo. El
          nombre de cada mes es un botón, porque ver el año sirve justamente para entrar a uno; sin eso habría
          que volver a las flechas y contar.
        </p>
        <KapiEventCalendar
          events={EVENTOS}
          month={MES}
          defaultView="year"
          onDateClick={(d, { view }) => kapiToast.info(`${d.toLocaleDateString("es")} · vista ${view}`)}
        />
      </DemoCard>

      <DemoCard title="El color es el tipo, y está verificado">
        <p className="kapi-muted chd-note">
          <code className="kapi-code">slot</code> toma la paleta de datos{" "}
          <code className="kapi-code">--kapi-series-1..8</code>, la misma que los gráficos y con el mismo
          orden fijo. No es coherencia decorativa: esa paleta tiene un gate que verifica que los pares
          adyacentes se distingan bajo daltonismo, y «un color por tipo de evento» es exactamente el caso que
          ese gate cubre. Sin <code className="kapi-code">slot</code>, un evento usa el acento del tema.
        </p>
      </DemoCard>
    </DemoPage>
  );
};
