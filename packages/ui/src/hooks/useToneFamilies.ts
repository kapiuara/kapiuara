import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties
} from "react";
import {
  resolveToneFamilies,
  resolveToneLook,
  type KapiToneFamilies,
  type KapiToneFamilyProblem
} from "./toneFamilyLogic";

const NO_NAMES: ReadonlySet<string> = new Set();

/** Nombres de las familias de tono registradas en la raíz `.kapi` más cercana. Interno. */
export const ToneFamilyNamesContext = createContext<ReadonlySet<string>>(NO_NAMES);

/**
 * Registro de una raíz: los nombres válidos (los de la raíz de arriba más los propios, porque las
 * variables CSS se heredan y una raíz anidada sigue viendo las familias de la de afuera) y los
 * problemas de lo que la app declaró. Los nombres y los problemas no dependen del esquema ni de la
 * tarjeta, así que se resuelven una vez por objeto de familias. Interno.
 */
export const useToneFamilyRegistry = (
  families: KapiToneFamilies | undefined
): { names: ReadonlySet<string>; problems: KapiToneFamilyProblem[] } => {
  const inherited = useContext(ToneFamilyNamesContext);
  return useMemo(() => {
    if (!families) return { names: inherited, problems: [] };
    const own = resolveToneFamilies(families, "light", { r: 255, g: 255, b: 255, a: 1 });
    return { names: new Set([...inherited, ...own.names]), problems: own.problems };
  }, [families, inherited]);
};

/**
 * Aviso de desarrollo: una familia que la app declaró mal se descarta, y un `tone` que apunta a
 * ella quedaría sin color. Una vez por familia y por raíz. En producción no hace nada. Interno.
 */
export const useToneFamilyProblemWarning = (problems: readonly KapiToneFamilyProblem[]): void => {
  const warned = useRef(new Set<string>());
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    for (const problem of problems) {
      if (warned.current.has(problem.name)) continue;
      warned.current.add(problem.name);
      console.warn(
        `KapiRoot toneFamilies: la familia "${problem.name}" no se registró (${problem.reason}). ${problem.detail}`
      );
    }
  }, [problems]);
};

/**
 * Un aviso por nombre y por componente, disparado en un efecto (no durante el render). Interno.
 *
 * El resolver se llama DURANTE el render y acá se anota el nombre en un ref; el efecto lo vacía
 * después. Tiene un costo conocido y acotado: si React descarta un render (modo concurrente,
 * StrictMode), el nombre anotado en ese render igual se avisa, aunque nunca se haya pintado. Se
 * acepta porque lo único que cambia es una línea de consola en desarrollo, el nombre avisado SÍ es
 * uno que la app pasó de verdad, y la alternativa —detectar dentro del efecto— obliga a duplicar
 * la resolución. A cambio, el dedup ahora es por NOMBRE y por vida del componente, no por cambio
 * de `tone`, que es lo que hace que una lista de 200 ítems con el mismo typo avise una sola vez.
 */
const useUnregisteredWarning = (component: string) => {
  const warned = useRef(new Set<string>());
  const pending = useRef<string[]>([]);
  useEffect(() => {
    if (pending.current.length === 0) return;
    const names = pending.current;
    pending.current = [];
    if (process.env.NODE_ENV === "production") return;
    for (const name of names) {
      if (warned.current.has(name)) continue;
      warned.current.add(name);
      console.warn(
        `${component}: tone="${name}" no es un tono de la librería ni una familia registrada ` +
          "(`toneFamilies` en KapiRoot / KapiShell). Se dibuja con el color por defecto del componente."
      );
    }
  });
  return useCallback((name: string | null) => {
    if (name !== null) pending.current.push(name);
  }, []);
};

/** Lo que devuelve el resolver: el tono a dibujar y, si es una familia, sus slots locales. */
export type KapiToneLookResult<T extends string> = {
  tone: T | undefined;
  style: CSSProperties | undefined;
};

/**
 * Resolver de tonos para un componente cuyo tono es **por ítem** (los puntos de `KapiTimeline`, las
 * opciones de `KapiSegmented`, los avatares de `KapiAvatarGroup`). `useToneLook` resuelve uno solo
 * y es un hook, así que no se puede llamar dentro de un `map`: esto se llama una vez arriba y
 * devuelve una función pura que se usa por ítem. Mismas reglas que `useToneLook`, mismo aviso de
 * desarrollo (una vez por nombre). Interno.
 */
export const useToneLookResolver = <T extends string>(
  component: string
): ((tone: T | undefined) => KapiToneLookResult<T>) => {
  const names = useContext(ToneFamilyNamesContext);
  const warn = useUnregisteredWarning(component);
  return useCallback(
    (tone: T | undefined) => {
      const look = resolveToneLook(names, tone);
      warn(look.unregistered);
      return { tone: look.tone, style: look.style as CSSProperties | undefined };
    },
    [names, warn]
  );
};

/**
 * Resuelve el `tone` de un componente. Un valor de la librería (o una forma como `solid`) pasa tal
 * cual y no lleva estilo. Una familia registrada vuelve con los cuatro slots locales en `style`.
 * Una que NO está registrada (typo, o una raíz sin `toneFamilies`) vuelve como `undefined`, o sea
 * el default del componente, y avisa en desarrollo: sin esto, `var(--kapi-family-x)` no existe y
 * el color se resuelve a nada, que es el fallo silencioso que esta librería no acepta. Interno.
 */
export const useToneLook = <T extends string>(
  component: string,
  tone: T | undefined
): KapiToneLookResult<T> => {
  // `resolve` es estable mientras no cambien las familias registradas, así que el objeto (y con él
  // el `style` inline) sobrevive al re-render: un objeto nuevo por render volvería a pintar.
  const resolve = useToneLookResolver<T>(component);
  return useMemo(() => resolve(tone), [resolve, tone]);
};
