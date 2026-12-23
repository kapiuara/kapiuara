import { useEffect, useState } from "react";
import { KapiBox, KapiButton, KapiCluster, KapiShell, KapiStack, KapiTitle } from "@kapiuara/ui";
import { KapiQuestionnaireResults } from "@kapiuara/forms";
import type { KapiResultFilterValue } from "@kapiuara/forms";
import { resultsFor } from "./results";

// `?vista=resultados` abre esta pantalla. Los filtros también se fijan desde la URL (`&sede=norte`,
// `&edad=mayor` cae por debajo del mínimo), y `&theme=dark` la muestra oscura.
const params = new URLSearchParams(window.location.search);
const initialFilter: KapiResultFilterValue = Object.fromEntries(
  ["sede", "edad", "turno"].flatMap((id) => {
    const value = params.get(id);
    return value === null ? [] : [[id, value]];
  })
);

export const ResultsScreen = () => {
  const [filter, setFilter] = useState(initialFilter);
  const [results, setResults] = useState(() => resultsFor(initialFilter));
  const [loading, setLoading] = useState(false);

  // La «API» tarda un momento; si el filtro cambia antes, la respuesta vieja se descarta.
  useEffect(() => {
    if (!loading) return undefined;
    const timer = window.setTimeout(() => {
      setResults(resultsFor(filter));
      setLoading(false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [filter, loading]);

  return (
    <KapiShell theme={params.get("theme") === "dark" ? "dark" : "light"}>
      <KapiCluster justify="center" align="start">
        <KapiBox maxWidth="xl">
          <KapiStack>
            <KapiTitle level={1} size="xl">
              Resultados: Biblioteca del barrio
            </KapiTitle>
            <KapiQuestionnaireResults
              results={results}
              filterValue={filter}
              onFilterChange={(next) => {
                setFilter(next);
                setLoading(true);
              }}
              loading={loading}
              actions={<KapiButton variant="outline">Descargar</KapiButton>}
            />
          </KapiStack>
        </KapiBox>
      </KapiCluster>
    </KapiShell>
  );
};
