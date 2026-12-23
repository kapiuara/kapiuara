import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@kapiuara/ui/styles.css";
import { App } from "./App";
import { BuilderScreen } from "./BuilderScreen";
import { ResultsScreen } from "./ResultsScreen";

const view = new URLSearchParams(window.location.search).get("vista");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {view === "resultados" ? <ResultsScreen /> : view === "armador" ? <BuilderScreen /> : <App />}
  </StrictMode>
);
