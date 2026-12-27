import type { KapiAccentName, KapiAppBarAccent, KapiContentWidth, KapiRailAccent } from "@kapiuara/ui";

/** Cómo navega cada sistema: sólo al costado (sin barra superior), sólo arriba, arriba + lateral (lista o tira), arriba + inferior en el celular. */
export type MarcoForma = "superior" | "superior-lateral" | "superior-rail" | "rail";

export type MarcoSistema = {
  id: string;
  nombre: string;
  accent: KapiAccentName;
  forma: MarcoForma;
  barra: KapiAppBarAccent;
  /** El color en el rail, para el que no tiene barra superior. */
  rail?: KapiRailAccent;
  ancho: KapiContentWidth;
  inferior: boolean;
  resumen: string;
};

/** Los cinco sistemas de ejemplo: mismo marco, distinto color y distinta navegación. */
export const SISTEMAS: readonly MarcoSistema[] = [
  {
    id: "portal",
    nombre: "Portal",
    accent: "blue",
    forma: "superior",
    barra: "stripe",
    ancho: "lg",
    inferior: true,
    resumen: "Sólo barra superior; en el celular, pestañas abajo."
  },
  {
    id: "gestion",
    nombre: "Gestión académica",
    accent: "teal",
    forma: "superior-lateral",
    barra: "tonal",
    ancho: "full",
    inferior: false,
    resumen: "Módulos arriba y secciones al costado; en el celular, módulos abajo y secciones en un cajón."
  },
  {
    id: "digesto",
    nombre: "Digesto",
    accent: "orange",
    forma: "superior-rail",
    barra: "stripe",
    ancho: "md",
    inferior: false,
    resumen: "Lateral que se pliega a tira de íconos; columna de lectura."
  },
  {
    id: "tramites",
    nombre: "Trámites",
    accent: "pink",
    forma: "superior",
    barra: "stripe",
    ancho: "md",
    inferior: false,
    resumen: "Sólo barra superior, sin navegación: una tarea por vez."
  },
  {
    id: "biblioteca",
    nombre: "Biblioteca",
    accent: "green",
    forma: "rail",
    barra: "none",
    rail: "tonal",
    ancho: "full",
    inferior: false,
    resumen: "Sólo rail al costado, sin barra superior; en el celular, el rail es la barra inferior."
  }
];
