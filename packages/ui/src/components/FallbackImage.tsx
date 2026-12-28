import { useState, type ImgHTMLAttributes, type ReactNode } from "react";

type FallbackImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "onError"> & {
  src: string;
  /** Lo que se dibuja si la imagen no carga. */
  fallback: ReactNode;
};

/**
 * Imagen decorativa con respaldo (interna). Guarda QUÉ `src` falló y no un booleano: así una URL nueva se
 * intenta de nuevo sola.
 */
export const FallbackImage = ({ src, fallback, ...rest }: FallbackImageProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (src === failedSrc) return <>{fallback}</>;
  return <img {...rest} src={src} alt="" onError={() => setFailedSrc(src)} />;
};
