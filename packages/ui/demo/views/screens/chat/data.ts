/* Datos fijos del demo de Chat: la pantalla entra en la regresión visual, así que nada depende del reloj
   ni del azar. */
import type { KapiChatMessage } from "@kapiuara/ui";

/** Id del usuario actual: sus mensajes son salientes. */
export const CHAT_ME = "yo";

/** "Ahora" del demo (miércoles 21 de octubre de 2026, 12:00): las etiquetas de día y hora salen de acá. */
export const CHAT_NOW = new Date(2026, 9, 21, 12, 0);

/** Un mensaje del demo: el mínimo de `KapiChatMessage` más su texto y el nombre de quien lo escribió. */
export type ChatMessage = KapiChatMessage & { text: string; name: string };

export type ChatContact = {
  id: string;
  name: string;
  /** Línea bajo el nombre de la conversación abierta. */
  subtitle: string;
  /** Quiénes están escribiendo ahora (fijo: no hay red). */
  typing: readonly string[];
  /** No leídos al abrir el demo. */
  unread: number;
  /** Primer mensaje no leído: ahí va el marcador del hilo. */
  firstUnreadId?: string;
};

const at = (day: number, hour: number, minute: number) => new Date(2026, 9, day, hour, minute);

const LUCIA = "Lucía Fernández";
const MARTIN = "Martín Giménez";
const EVALUACION = "Evaluación de entradas";
const RRHH = "Recursos Humanos";

export const CHAT_CONTACTS: readonly ChatContact[] = [
  {
    id: "lucia",
    name: LUCIA,
    subtitle: "Secretaría académica",
    typing: [LUCIA],
    unread: 0,
    firstUnreadId: "lucia-7"
  },
  {
    id: "evaluación",
    name: EVALUACION,
    subtitle: "3 personas",
    typing: ["Rosa", "Martín"],
    unread: 128,
    firstUnreadId: "evaluación-1"
  },
  {
    id: "martin",
    name: MARTIN,
    subtitle: "Despacho de Decanato",
    typing: [],
    unread: 2,
    firstUnreadId: "martin-3"
  },
  { id: "rrhh", name: RRHH, subtitle: "Liquidaciones", typing: [], unread: 1, firstUnreadId: "rrhh-2" }
];

export const CHAT_SEED: Readonly<Record<string, readonly ChatMessage[]>> = {
  lucia: [
    {
      id: "lucia-1",
      authorId: "lucia",
      name: LUCIA,
      at: at(14, 16, 5),
      text: "¿Pudiste revisar el expediente?"
    },
    {
      id: "lucia-2",
      authorId: "lucia",
      name: LUCIA,
      at: at(14, 16, 6),
      text: "Me falta la firma de la secretaría."
    },
    {
      id: "lucia-3",
      authorId: CHAT_ME,
      name: "Yo",
      at: at(14, 16, 20),
      status: "read",
      text: "Sí, lo reviso hoy."
    },
    {
      id: "lucia-4",
      authorId: CHAT_ME,
      name: "Yo",
      at: at(19, 9, 12),
      status: "read",
      text: "Ya está firmado."
    },
    { id: "lucia-5", authorId: "lucia", name: LUCIA, at: at(19, 9, 30), text: "Perfecto, gracias." },
    {
      id: "lucia-6",
      authorId: CHAT_ME,
      name: "Yo",
      at: at(20, 18, 2),
      status: "delivered",
      text: "Te lo mando mañana temprano."
    },
    {
      id: "lucia-7",
      authorId: "lucia",
      name: LUCIA,
      at: at(21, 8, 40),
      text: "Buen día, ¿llegó el documento?"
    },
    {
      id: "lucia-8",
      authorId: "lucia",
      name: LUCIA,
      at: at(21, 8, 41),
      text: "Lo necesito antes del mediodía."
    }
  ],
  evaluación: [
    {
      id: "evaluación-1",
      authorId: "rosa",
      name: "Rosa",
      at: at(21, 10, 12),
      text: "Ya está el expediente."
    },
    {
      id: "evaluación-2",
      authorId: "martin",
      name: "Martín",
      at: at(21, 10, 15),
      text: "Lo paso a Decanato."
    }
  ],
  martin: [
    {
      id: "martin-1",
      authorId: CHAT_ME,
      name: "Yo",
      at: at(20, 11, 0),
      status: "read",
      text: "¿Tienes la planilla?"
    },
    { id: "martin-2", authorId: "martin", name: MARTIN, at: at(20, 11, 30), text: "Sí, te la envío." },
    { id: "martin-3", authorId: "martin", name: MARTIN, at: at(20, 11, 31), text: "Perfecto, gracias." }
  ],
  rrhh: [
    {
      id: "rrhh-1",
      authorId: CHAT_ME,
      name: "Yo",
      at: at(19, 15, 0),
      status: "read",
      text: "Falta mi recibo."
    },
    { id: "rrhh-2", authorId: "rrhh", name: RRHH, at: at(19, 15, 40), text: "Te mandamos el recibo." }
  ]
};
