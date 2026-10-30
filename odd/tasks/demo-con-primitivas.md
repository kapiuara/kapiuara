# Las pantallas del demo se construyen con las primitivas, no con divs

## Objetivo

Que las pantallas de ejemplo de `@kapiuara/ui` se armen con las primitivas de layout del propio
design system, y que cada lugar donde **no se pueda** quede anotado como primitiva faltante.

## Problema (medido, no supuesto)

Pregunta del usuario: «¿en las demos estás usando div o estás usando los componentes de primitivas
de layout?». Medido en `packages/ui/demo/views/screens/`:

| | |
|---|---|
| `<div>` crudos | **223** |
| `<section>` | 21 |
| componentes `Kapi*` (todos) | 357 |
| **primitivas de layout** | **20** |

Desglose de esas 20: `KapiCluster` 7, `KapiGrid` 5, `KapiCard` 4, `KapiDivider` 4, y
**`KapiStack` 0, `KapiPageHeader` 0, `KapiScrollArea` 0**.

Peor archivo: `PersonaDetailView.tsx` con 69 divs. Después `CarreraPanel.tsx` 29 y
`PersonasListView.tsx` 24.

De esos 223 divs:

| | |
|---|---|
| con alguna clase `kapi-*` (reusan el CSS del sistema) | 68 |
| **sólo con clases propias** | **118** |
| sin `className` (envoltorios puros) | 17 |

Y lo más elocuente: divs cuya **propia clase anuncia la primitiva que querían ser**.

| la clase dice… | divs | primitiva que ya existe | usos hoy |
|---|---|---|---|
| `head` / `header` | **19** | `KapiPageHeader` | **0** |
| `stack` | **18** | `KapiStack` | **0** |
| `row` | 11 | `KapiCluster` | 7 |
| `actions` / `toolbar` | 9 | `KapiCluster` | — |
| `grid` / `kpis` / `cols` | 5 | `KapiGrid` | 5 |
| `list` | 2 | — | — |

**64 divs que se llaman a sí mismos como la primitiva que no usaron.** `scr__head` escrito 19
veces mientras `KapiPageHeader` junta polvo.

Y el número que mide el agujero de otra forma:

```
CSS propio del demo:    2355 líneas   (screens.css 685 + digesto.css 602 + tramites.css 275 = 1562)
CSS del design system:  9966 líneas
```

## Por qué importa (y por qué NO es cosmética)

Es el mismo riesgo que el punto ciego de ancho de celular, en otra dimensión. Las pantallas de
ejemplo **parecen** la prueba de que la librería puede construir autogestión, gestión, trámites y
portal. Medidas, son en buena parte la prueba de que **CSS** puede.

Cuando el equipo migre, va a escribir esas 1562 líneas otra vez, en su repo, donde nadie las
revisa. Y cada primitiva que hoy falta —y que el demo tapó escribiendo CSS a mano— la van a
descubrir ellos, tarde.

**El entregable más valioso de esta tarea no es el diff: es la lista de primitivas faltantes.**
Cada div que no se pueda convertir es una pieza que el design system le debe a la migración.

## No es la primera vez (y por eso no alcanza con arreglar casos)

`odd/tasks/demo-usa-el-design-system.md` (2026-10-27, cerrado) atacó la misma causa raíz en
**cuatro casos puntuales** que el usuario reportó probando el demo. El más elocuente:
`PersonaDetailView.tsx` escribía `<div className="kapi-tabs" role="tablist">` copiando las clases
de `kapi.css` sin usar `KapiTabs`, y como el indicador deslizante lo monta `useSlidingIndicator`
—que sólo corre dentro del componente— la tab activa no tenía fondo ni animaba. «No tiene color» y
«no tiene animación» eran el mismo bug, y el bug era no haber usado el componente.

Aquel lote arregló los cuatro que se vieron. Esta tarea va por los que **todavía no se vieron**:
mientras haya 19 `scr__head` escritos a mano, el próximo está esperando.

## Alcance autorizado

- `packages/ui/demo/views/screens/`: reemplazar por primitivas los divs cuyo rol es layout, y
  borrar el CSS que queda muerto.
- `packages/ui/src/components/layout/`: **sólo** si aparece un hueco real y chico. Una primitiva
  nueva de verdad sale a su propia tarea con su propio PR; acá se anota, no se improvisa.
- Las baselines que se muevan.

Fuera de alcance:

- Cambiar lo que las pantallas muestran. **El resultado visual tiene que ser idéntico**, y eso lo
  prueba la regresión visual: si una baseline se mueve, o el cambio no era equivalente o había un
  defecto escondido. Las dos cosas hay que mirarlas, no aceptarlas.
- Los divs que ya llevan clases `kapi-*` y los 17 sin `className`: un div de agrupación sin estilo
  no es una falla.
- `demo/views/` fuera de `screens/` (el catálogo de componentes es otra cosa).

## Criterio de hecho

1. Los 64 divs «con nombre de primitiva» bajan a cerca de cero, o cada sobreviviente tiene
   anotado por qué no se pudo.
2. La regresión visual queda en verde **sin mover baselines**, o cada baseline movida tiene su
   explicación medida.
3. Sale una lista de primitivas faltantes, con cuántas veces apareció cada una.

## Tareas

- [ ] **T1 · Inventario por archivo.** Clasificar los 223 divs: layout convertible, clase `kapi-*`,
      agrupación sin estilo, y hueco real. Delegado (son 20+ archivos).
- [ ] **T2 · Convertir, archivo por archivo**, empezando por `PersonaDetailView.tsx` (69),
      `CarreraPanel.tsx` (29) y `PersonasListView.tsx` (24). Delegado.
- [ ] **T3 · Borrar el CSS muerto** que queda en `screens.css` y amigos.
- [ ] **T4 · La lista de primitivas faltantes**, al doc y al README.

## Entrega

Esto va a pasar holgadamente las 400 líneas y **sí** se puede cortar: un PR por archivo o por
grupo de pantallas, cada uno con la regresión visual en verde. Estrategia: `stacked-to-main`, no
`single-pr`. Ojo con el presupuesto de minutos de Actions.

## Progreso

(Sin empezar. Depende de que entre el masonry.)
