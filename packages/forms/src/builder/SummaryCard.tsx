import type { ReactNode } from "react";
import {
  KapiBox,
  KapiCard,
  KapiCluster,
  KapiStack,
  KapiText,
  KapiTitle,
  KapiUnstyledButton
} from "@kapiuara/ui";

/**
 * El resumen de una pregunta o de una sección: el título, que la abre, sus marcas y sus acciones.
 * Es bajo a propósito: en una encuesta larga lo que importa es ver muchas a la vez.
 */
export const SummaryCard = ({
  id,
  toggleId,
  level,
  expanded,
  selected,
  nested,
  title,
  kind,
  marks,
  actions,
  onToggle,
  children,
  below
}: {
  /** El `id` del resumen con sus propiedades, sin lo de `below`. */
  id: string;
  toggleId: string;
  level: 2 | 3 | 4 | 5 | 6;
  expanded: boolean;
  selected: boolean;
  /** Va dentro de otra tarjeta: sin sombra. */
  nested: boolean;
  title: ReactNode;
  /** Qué es: el tipo de la pregunta, o cuántas tiene la sección. */
  kind: string;
  marks: ReactNode;
  actions: ReactNode;
  onToggle: () => void;
  /** Sus propiedades, si está abierta. */
  children?: ReactNode;
  /** Lo que contiene, debajo de todo: las preguntas de una sección. */
  below?: ReactNode;
}) => (
  <KapiCard flush bordered nested={nested} selected={selected}>
    <KapiBox id={id} padX="md" padY="xs">
      <KapiStack>
        <KapiCluster justify="between" density="compact" wrap={false}>
          <KapiBox grow shrink>
            <KapiStack gap="xs">
              <KapiTitle level={level} size="md">
                <KapiUnstyledButton id={toggleId} fullWidth aria-expanded={expanded} onClick={onToggle}>
                  {/* Un relleno en línea: agranda lo que se puede tocar sin hacer más alta la tarjeta. */}
                  <KapiBox as="span" padY="sm">
                    {title}
                  </KapiBox>
                </KapiUnstyledButton>
              </KapiTitle>
              <KapiCluster density="compact">
                <KapiText size="sm" muted as="span">
                  {kind}
                </KapiText>
                {marks}
              </KapiCluster>
            </KapiStack>
          </KapiBox>
          <KapiCluster gap="xs" wrap={false}>
            {actions}
          </KapiCluster>
        </KapiCluster>
        {children}
      </KapiStack>
    </KapiBox>
    {below}
  </KapiCard>
);
