// Interno: no sale por ningún barril. Recortar y pasar a minúsculas igual que Go, que es el
// lenguaje del evaluador de origen. `String.prototype.trim` y `toLowerCase` difieren en un puñado
// de puntos de código, y con uno solo distinto el front y el backend dejan de decidir lo mismo.

/**
 * Si un punto de código es un espacio para `unicode.IsSpace` de Go. Respecto de `trim()`: U+0085
 * lo es y U+FEFF no.
 */
export const isFormSpace = (code: number): boolean =>
  (code >= 0x09 && code <= 0x0d) ||
  code === 0x20 ||
  code === 0x85 ||
  code === 0xa0 ||
  code === 0x1680 ||
  (code >= 0x2000 && code <= 0x200a) ||
  code === 0x2028 ||
  code === 0x2029 ||
  code === 0x202f ||
  code === 0x205f ||
  code === 0x3000;

/** Un texto sin espacios a los costados, como `strings.TrimSpace` de Go. */
export const trimFormSpace = (text: string): string => {
  // Todos los espacios están en el plano básico: alcanza con mirar unidades UTF-16.
  let start = 0;
  let end = text.length;
  while (start < end && isFormSpace(text.charCodeAt(start))) start++;
  while (end > start && isFormSpace(text.charCodeAt(end - 1))) end--;
  return text.slice(start, end);
};

/**
 * Un texto en minúsculas, como `strings.ToLower` de Go: cada punto de código por separado, sin
 * mirar los vecinos. Una sigma mayúscula da siempre `σ` (nunca la `ς` final) y la I con punto
 * (U+0130) da una `i` sola, sin el punto combinable que agrega `toLowerCase`.
 */
export const lowerFormText = (text: string): string => {
  let lowered = "";
  for (const char of text) {
    // De a un punto de código no hay contexto; si la minúscula trae más de uno, vale el primero.
    const first = char.toLowerCase().codePointAt(0);
    lowered += first === undefined ? char : String.fromCodePoint(first);
  }
  return lowered;
};
