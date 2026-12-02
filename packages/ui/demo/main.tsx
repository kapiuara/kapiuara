import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { MarcoInstitucional } from "./marco/MarcoInstitucional";
// Estilos del design system: el import va explícito (el barrel es sideEffects:false y tree-shakearía el css).
import "../src/styles/fonts.css";
import "../src/styles/index.css";
import "./demoScreens.css";
import "./demo.css";

// `?marco=<sistema>` abre el «Marco institucional» a pantalla completa en vez del catálogo: el marco
// ES la página, y la barra inferior y el cajón miran el ancho de la ventana.
const params = new URLSearchParams(window.location.search);
const marco = params.get("marco");

createRoot(document.getElementById("root")!).render(
  <StrictMode>{marco ? <MarcoInstitucional id={marco} tema={params.get("tema")} /> : <App />}</StrictMode>
);
