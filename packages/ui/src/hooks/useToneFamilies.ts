import { createContext, useContext, useEffect, useMemo, useRef, type CSSProperties } from "react";
import {
  RESERVED_TONE_NAMES,
  resolveToneFamilies,
  toneFamilyStyle,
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
 * Resuelve el `tone` de un componente. Un valor de la librería (o una forma como `solid`) pasa tal
 * cual y no lleva estilo. Una familia registrada vuelve con los cuatro slots locales en `style`.
 * Una que NO está registrada (typo, o una raíz sin `toneFamilies`) vuelve como `undefined`, o sea
 * el default del componente, y avisa en desarrollo: sin esto, `var(--kapi-family-x)` no existe y
 * el color se resuelve a nada, que es el fallo silencioso que esta librería no acepta. Interno.
 */
export const useToneLook = <T extends string>(
  component: string,
  tone: T | undefined
): { tone: T | undefined; style: CSSProperties | undefined } => {
  const names = useContext(ToneFamilyNamesContext);
  const custom = tone !== undefined && !RESERVED_TONE_NAMES.has(tone);
  const registered = custom && names.has(tone);
  const warned = useRef<string | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (!custom || registered || warned.current === tone) return;
    warned.current = tone;
    console.warn(
      `${component}: tone="${tone}" no es un tono de la librería ni una familia registrada ` +
        "(`toneFamilies` en KapiRoot / KapiShell). Se dibuja con el color por defecto del componente."
    );
  }, [component, tone, custom, registered]);
  return useMemo(
    () => ({
      tone: custom && !registered ? undefined : tone,
      style: registered ? (toneFamilyStyle(tone) as CSSProperties) : undefined
    }),
    [tone, custom, registered]
  );
};
