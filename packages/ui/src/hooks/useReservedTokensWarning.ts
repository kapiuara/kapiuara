import { useEffect, useRef } from "react";
import { reservedBrandTokens, resolveBrandTheme, type KapiBrandTheme } from "./themeColorsLogic";

/** Aviso de desarrollo: la marca quiere fijar un token de estructura, que se ignora. Una vez por raíz. */
export const useReservedTokensWarning = (brand: KapiBrandTheme | undefined) => {
  const warned = useRef(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || warned.current) return;
    const names = (["light", "dark"] as const).flatMap((scheme) =>
      reservedBrandTokens(resolveBrandTheme(brand, scheme)?.tokens)
    );
    if (names.length === 0) return;
    warned.current = true;
    console.warn(
      `KapiRoot: la marca no puede fijar ${[...new Set(names)].join(", ")}. Son de la estructura, no de la ` +
        "identidad, y se ignoran. Para cambiar el alto de los controles usa `density`."
    );
  }, [brand]);
};
