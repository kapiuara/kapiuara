import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// Estilos del design system: el import va explícito (el barrel es sideEffects:false y tree-shakearía el css).
import "../src/styles/fonts.css";
import "../src/styles/index.css";
import "./demoScreens.css";
import "./demo.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
