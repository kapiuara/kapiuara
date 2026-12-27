/* Un libro de Excel (`.xlsx`) sin dependencias: XML de SpreadsheetML adentro de un zip. */
import { downloadBlob } from "./downloadLogic";

/** Lo que puede llevar una celda. Una fecha sale con el día y la hora locales. */
export type KapiXlsxValue = string | number | boolean | Date | null | undefined;

/** Una celda con formato. */
export type KapiXlsxStyledCell = {
  value?: KapiXlsxValue;
  bold?: boolean | undefined;
  /** Alineación horizontal. */
  align?: "left" | "center" | "right" | undefined;
  /** Color de fondo, `#rrggbb`. */
  fill?: string | undefined;
  /** Borde fino en los cuatro lados. */
  border?: boolean | undefined;
  /** Parte el texto en renglones. */
  wrap?: boolean | undefined;
  /** Formato de Excel: `0%`, `#,##0.00`, `dd/mm/yyyy`. */
  format?: string | undefined;
  /** Columnas que ocupa. Las celdas que tapa siguen en la fila, vacías (`null`). */
  colSpan?: number | undefined;
  /** Filas que ocupa. Las celdas que tapa siguen en sus filas, vacías (`null`). */
  rowSpan?: number | undefined;
};

export type KapiXlsxCell = KapiXlsxValue | KapiXlsxStyledCell;

/** Una hoja del libro. */
export type KapiXlsxSheet = {
  /** Nombre de la pestaña. Se corrige si Excel no lo acepta (31 caracteres, sin `: \ / ? * [ ]`). @default "Hoja 1" */
  name?: string | undefined;
  /** Las filas, con el encabezado incluido. */
  rows: readonly (readonly KapiXlsxCell[])[];
  /** Cuántas filas de arriba son encabezado: van en negrita y quedan fijas al bajar. @default 0 */
  headerRows?: number | undefined;
  /** Ancho de cada columna, en caracteres. Una sin ancho toma el de su texto más largo (de 8 a 60). */
  widths?: readonly (number | undefined)[] | undefined;
};

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const MAX_ROWS = 1_048_576;
const MAX_COLUMNS = 16_384;
const MAX_TEXT = 32_767;

const isStyled = (cell: KapiXlsxCell): cell is KapiXlsxStyledCell =>
  typeof cell === "object" && cell !== null && !(cell instanceof Date);
const toStyled = (cell: KapiXlsxCell): KapiXlsxStyledCell => (isStyled(cell) ? cell : { value: cell });

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

/** Texto para XML. Un carácter de control o medio par sustituto harían que Excel diga que el archivo está dañado. */
const xml = (text: string): string =>
  text
    .replace(CONTROL, "")
    // Sin lookbehind: un Safari anterior al 16.4 no podría ni leer el módulo.
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (m) => (m.length === 2 ? m : "\uFFFD"))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Excel lee `_x0041_` como «A»: se escapa el primer guion bajo para que quede tal cual. */
const cellText = (text: string): string => xml(text.replace(/_(?=x[0-9a-f]{4}_)/gi, "_x005F_"));

/** Letra de una columna desde 0: `A`, `Z`, `AA`. */
export const xlsxColumn = (index: number): string => {
  let out = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    out = String.fromCharCode(65 + ((n - 1) % 26)) + out;
  return out;
};

/** Días desde el 30/12/1899 con la hora local; `null` antes de marzo de 1900, que Excel no cuenta bien. */
export const xlsxDate = (date: Date): number | null => {
  // `Date.UTC` lee un año 26 como 1926: el año se pone aparte.
  const local = new Date(0);
  local.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  local.setUTCHours(date.getHours(), date.getMinutes(), date.getSeconds());
  const serial = (local.getTime() - Date.UTC(1899, 11, 30)) / 86_400_000;
  return serial >= 61 ? serial : null;
};

const hasTime = (date: Date) => date.getHours() + date.getMinutes() + date.getSeconds() > 0;

/** Los nombres de las hojas como los acepta Excel, sin repetir (tampoco por mayúsculas). */
export const xlsxSheetNames = (names: readonly (string | undefined)[]): string[] => {
  const used = new Set<string>();
  return names.map((name, i) => {
    const clean = (name ?? "")
      .replace(CONTROL, "")
      .replace(/[:\\/?*[\]]/g, " ")
      .trim()
      .slice(0, 31)
      .replace(/^[\s']+|[\s']+$/g, "");
    const base = clean || `Hoja ${i + 1}`;
    let out = base;
    for (let n = 2; used.has(out.toLowerCase()); n++) {
      const suffix = ` (${n})`;
      out = base.slice(0, 31 - suffix.length) + suffix;
    }
    used.add(out.toLowerCase());
    return out;
  });
};

const cellWidth = (value: KapiXlsxValue): number => {
  if (value === null || value === undefined) return 0;
  if (value instanceof Date) return hasTime(value) ? 16 : 10;
  return Math.max(
    ...String(value)
      .split("\n")
      .map((line) => line.length)
  );
};

/** Junta los estilos distintos del libro: una celda guarda el número del suyo. */
const styleBook = () => {
  const fills: string[] = [];
  const formats: string[] = [];
  const styles: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  const indexOf = (list: string[], item: string) => {
    const at = list.indexOf(item);
    return at === -1 ? list.push(item) - 1 : at;
  };
  return {
    add: (cell: KapiXlsxStyledCell, bold: boolean, format: string | undefined): number => {
      const color = /^#?([0-9a-f]{6})$/i.exec(cell.fill ?? "")?.[1]?.toUpperCase();
      // Los rellenos 0 y 1 son fijos del formato; los formatos propios empiezan en 164.
      const fill = color ? indexOf(fills, color) + 2 : 0;
      const numFmt = format ? indexOf(formats, format) + 164 : 0;
      const align = [
        cell.align && `horizontal="${cell.align}"`,
        cell.align === "center" && 'vertical="center"',
        cell.wrap && 'wrapText="1"'
      ]
        .filter(Boolean)
        .join(" ");
      if (!bold && !fill && !numFmt && !cell.border && !align) return 0;
      return indexOf(
        styles,
        `<xf numFmtId="${numFmt}" fontId="${bold ? 1 : 0}" fillId="${fill}" borderId="${cell.border ? 1 : 0}" xfId="0"` +
          ` applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"` +
          (align ? ` applyAlignment="1"><alignment ${align}/></xf>` : "/>")
      );
    },
    xml: () =>
      `<styleSheet xmlns="${MAIN}">` +
      (formats.length
        ? `<numFmts count="${formats.length}">${formats.map((f, i) => `<numFmt numFmtId="${i + 164}" formatCode="${xml(f)}"/>`).join("")}</numFmts>`
        : "") +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      `<fills count="${fills.length + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
      fills
        .map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/></patternFill></fill>`)
        .join("") +
      '</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' +
      ["left", "right", "top", "bottom"]
        .map((s) => `<${s} style="thin"><color rgb="FFBFBFBF"/></${s}>`)
        .join("") +
      '<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      `<cellXfs count="${styles.length}">${styles.join("")}</cellXfs>` +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  };
};

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";

const sheetXml = (sheet: KapiXlsxSheet, styles: ReturnType<typeof styleBook>): string => {
  const { rows, headerRows = 0, widths = [] } = sheet;
  const columns = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (rows.length > MAX_ROWS || columns > MAX_COLUMNS) {
    throw new RangeError(`Una hoja de Excel admite ${MAX_ROWS} filas y ${MAX_COLUMNS} columnas.`);
  }
  const measured = Array.from({ length: columns }, () => 0);
  const merges: string[] = [];
  /* El borde y el fondo de una unión se dibujan celda por celda: las tapadas llevan el formato de la primera. */
  const covered = new Map<string, KapiXlsxStyledCell>();
  const body = rows.map((row, r) => {
    const cells = row.map((raw, c) => {
      const cell = raw === null || raw === undefined ? (covered.get(`${r},${c}`) ?? {}) : toStyled(raw);
      const ref = `${xlsxColumn(c)}${r + 1}`;
      const [across, down] = [Math.max(1, cell.colSpan ?? 1), Math.max(1, cell.rowSpan ?? 1)];
      if (across * down > 1) {
        merges.push(`${ref}:${xlsxColumn(c + across - 1)}${r + down}`);
        const look = { ...cell, value: null, colSpan: 1, rowSpan: 1 };
        for (let y = r; y < r + down; y++)
          for (let x = c; x < c + across; x++) if (x !== c || y !== r) covered.set(`${y},${x}`, look);
      }
      let { value } = cell;
      // Una celda que ocupa varias columnas no dice el ancho de la suya.
      if (across === 1) measured[c] = Math.max(measured[c] ?? 0, cellWidth(value));
      let format = cell.format;
      if (value instanceof Date) {
        const serial = xlsxDate(value);
        if (serial !== null) {
          format ??= hasTime(value) ? "dd/mm/yyyy hh:mm" : "dd/mm/yyyy";
          value = serial;
        } else value = Number.isNaN(value.getTime()) ? null : value.toLocaleDateString("es");
      }
      const style = styles.add(cell, cell.bold ?? r < headerRows, format);
      const open = `<c r="${ref}"${style ? ` s="${style}"` : ""}`;
      if (typeof value === "number" && Number.isFinite(value)) return `${open}><v>${value}</v></c>`;
      if (typeof value === "boolean") return `${open} t="b"><v>${value ? 1 : 0}</v></c>`;
      if (typeof value === "string" && value !== "") {
        return `${open} t="inlineStr"><is><t xml:space="preserve">${cellText(value.slice(0, MAX_TEXT))}</t></is></c>`;
      }
      return style ? `${open}/>` : "";
    });
    return `<row r="${r + 1}">${cells.join("")}</row>`;
  });
  const cols = measured.map((chars, c) => {
    const width = widths[c] ?? Math.min(60, Math.max(8, chars + 2));
    return `<col min="${c + 1}" max="${c + 1}" width="${width}" customWidth="1"/>`;
  });
  const pane =
    headerRows > 0
      ? `<pane ySplit="${headerRows}" topLeftCell="A${headerRows + 1}" activePane="bottomLeft" state="frozen"/>`
      : "";
  return (
    `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>` +
    (cols.length ? `<cols>${cols.join("")}</cols>` : "") +
    `<sheetData>${body.join("")}</sheetData>` +
    (merges.length
      ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`
      : "") +
    "</worksheet>"
  );
};

let crcTable: Uint32Array | undefined;
const crc32 = (bytes: Uint8Array): number => {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

/** Comprime con lo que trae el navegador; `null` donde no está, y el archivo va sin comprimir. */
const deflate = async (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer> | null> => {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new Response(bytes).body?.pipeThrough(new CompressionStream("deflate-raw"));
    return stream ? new Uint8Array(await new Response(stream).arrayBuffer()) : null;
  } catch {
    return null;
  }
};

/** Números de 2 o 4 bytes, el menos significativo primero, como los pide el zip. */
const fields = (...values: readonly (readonly [value: number, size: 2 | 4])[]): number[] =>
  values.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 0xff));

const zip = async (files: readonly (readonly [name: string, text: string])[]) => {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  const push = (list: Uint8Array[], ...chunks: Uint8Array[]) => {
    for (const chunk of chunks) list.push(chunk);
    return chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  };
  for (const [path, text] of files) {
    const name = encoder.encode(path);
    const raw = encoder.encode(text);
    const packed = await deflate(raw);
    const data = packed ?? raw;
    // Versión, nombres en UTF-8, método, y una fecha fija (1/1/1980) para que el mismo libro dé los mismos bytes.
    const common = fields(
      [20, 2],
      [0x0800, 2],
      [packed ? 8 : 0, 2],
      [0, 2],
      [0x21, 2],
      [crc32(raw), 4],
      [data.length, 4],
      [raw.length, 4],
      [name.length, 2],
      [0, 2]
    );
    const start = offset;
    offset += push(parts, Uint8Array.from([...fields([0x04034b50, 4]), ...common]), name, data);
    push(
      directory,
      Uint8Array.from([
        ...fields([0x02014b50, 4], [20, 2]),
        ...common,
        ...fields([0, 2], [0, 2], [0, 2], [0, 4], [start, 4])
      ]),
      name
    );
  }
  const size = directory.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = fields(
    [0x06054b50, 4],
    [0, 2],
    [0, 2],
    [files.length, 2],
    [files.length, 2],
    [size, 4],
    [offset, 4],
    [0, 2]
  );
  const all = [...parts, ...directory, Uint8Array.from(end)];
  const out = new Uint8Array(all.reduce((sum, chunk) => sum + chunk.length, 0));
  let at = 0;
  for (const chunk of all) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
};

/**
 * Los bytes de un libro `.xlsx` con una o más hojas. El texto entra siempre como texto: algo que empieza con
 * `=` no se ejecuta como fórmula, y un número escrito como texto (`"007"`) conserva sus ceros.
 */
export const buildXlsx = async (sheets: readonly KapiXlsxSheet[]): Promise<Uint8Array<ArrayBuffer>> => {
  // Un libro sin hojas no abre.
  const book: readonly KapiXlsxSheet[] = sheets.length ? sheets : [{ rows: [] }];
  const names = xlsxSheetNames(book.map((s) => s.name));
  const styles = styleBook();
  const pages = book.map((sheet, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheet, styles)] as const);
  const type = (part: string, kind: string) =>
    `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;
  const styleId = `rId${book.length + 1}`;
  return zip([
    [
      "[Content_Types].xml",
      `${HEAD}<Types xmlns="${PACKAGE}/content-types">` +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        type("/xl/workbook.xml", "sheet.main") +
        type("/xl/styles.xml", "styles") +
        pages.map(([path]) => type(`/${path}`, "worksheet")).join("") +
        "</Types>"
    ],
    [
      "_rels/.rels",
      `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${RELS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`
    ],
    [
      "xl/workbook.xml",
      `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${RELS}"><sheets>` +
        names.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") +
        "</sheets></workbook>"
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">` +
        names
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 1}" Type="${RELS}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
          )
          .join("") +
        `<Relationship Id="${styleId}" Type="${RELS}/styles" Target="styles.xml"/></Relationships>`
    ],
    ["xl/styles.xml", HEAD + styles.xml()],
    ...pages
  ]);
};

/** Arma un libro y lo baja. Agrega `.xlsx` si falta. */
export const downloadXlsx = async (fileName: string, sheets: readonly KapiXlsxSheet[]): Promise<void> => {
  const base = fileName.trim() || "planilla";
  downloadBlob(
    new Blob([await buildXlsx(sheets)], { type: XLSX_MIME }),
    /\.xlsx$/i.test(base) ? base : `${base}.xlsx`
  );
};
