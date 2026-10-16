/** Tokens núcleo de la identidad Suave (semilla; espejo de tokens.css). */
export const tokens = {
  colorPrimary: "#5457e0",
  colorPrimaryInk: "#4345c4",
  colorPrimarySoft: "#ecebfb",
  colorInk: "#342f4a",
  colorInk2: "#4a4766",
  colorInk3: "#6b688a",
  colorMuted: "#8b88a3",
  colorBg: "#f4f2fb",
  colorCard: "#ffffff",
  colorBorder: "#e7e3f4",
  radius: "16px",
  controlHeightSm: "32px",
  controlHeight: "40px",
  controlHeightLg: "48px",
} as const;

export type Tokens = typeof tokens;
