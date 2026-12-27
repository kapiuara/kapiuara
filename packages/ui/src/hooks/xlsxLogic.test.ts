import { inflateRawSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildXlsx, xlsxColumn, xlsxDate, xlsxSheetNames, type KapiXlsxCell } from "./xlsxLogic";

/** Reads the zip by its central directory, as Excel does. */
const unzip = (bytes: Uint8Array): Record<string, string> => {
  const buf = Buffer.from(bytes);
  const end = buf.length - 22;
  expect(buf.readUInt32LE(end)).toBe(0x06054b50);
  const files: Record<string, string> = {};
  let at = buf.readUInt32LE(end + 16);
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    expect(buf.readUInt32LE(at)).toBe(0x02014b50);
    const [method, size, full, nameLength, local] = [
      buf.readUInt16LE(at + 10),
      buf.readUInt32LE(at + 20),
      buf.readUInt32LE(at + 24),
      buf.readUInt16LE(at + 28),
      buf.readUInt32LE(at + 42)
    ];
    expect(buf.readUInt32LE(local)).toBe(0x04034b50);
    const start = local + 30 + nameLength;
    const data = buf.subarray(start, start + size);
    const raw = method === 8 ? inflateRawSync(data) : data;
    expect(raw.length).toBe(full);
    files[buf.toString("utf8", at + 46, at + 46 + nameLength)] = raw.toString("utf8");
    at += 46 + nameLength;
  }
  return files;
};
const sheet = async (rows: KapiXlsxCell[][], extra = {}) => {
  const files = unzip(await buildXlsx([{ rows, ...extra }]));
  return { xml: files["xl/worksheets/sheet1.xml"]!, styles: files["xl/styles.xml"]! };
};

afterEach(() => vi.unstubAllGlobals());

describe("buildXlsx", () => {
  it("writes each kind of value as its own", async () => {
    const { xml } = await sheet([["007", 7, true, null, "", Number.NaN, "=1+1"]]);
    expect(xml).toContain('<c r="A1" t="inlineStr"><is><t xml:space="preserve">007</t></is></c>');
    expect(xml).toContain('<c r="B1"><v>7</v></c><c r="C1" t="b"><v>1</v></c>');
    expect(xml).toContain('<c r="G1" t="inlineStr"><is><t xml:space="preserve">=1+1</t></is></c>');
    expect(xml).not.toMatch(/r="[DEF]1"|<f>/);
  });

  it("escapes, and drops what would make Excel call the file damaged", async () => {
    const { xml } = await sheet([['<a> & "b"\u0001', "😀 \ud800", "x".repeat(40_000)]]);
    expect(xml).toContain("&lt;a&gt; &amp; &quot;b&quot;<");
    expect(xml).toContain("😀 \uFFFD<");
    expect(xml).toContain(`>${"x".repeat(32_767)}<`);
  });

  it("a text that looks like an Excel escape stays as it is", async () => {
    const { xml } = await sheet([["_x0041_x0042_ a_x1"]]);
    expect(xml).toContain(">_x005F_x0041_x005F_x0042_ a_x1<");
  });

  it("dates keep the local day, with the hour only when there is one", async () => {
    const { xml, styles } = await sheet([
      [new Date(2026, 6, 31), new Date(2026, 6, 31, 12), new Date(1850, 0, 2)]
    ]);
    expect(xml).toContain("<v>46234</v>");
    expect(xml).toContain("<v>46234.5</v>");
    expect(xml).toContain(">2/1/1850<");
    expect(styles).toContain('formatCode="dd/mm/yyyy"');
    expect(styles).toContain('formatCode="dd/mm/yyyy hh:mm"');
    expect(xlsxDate(new Date(1900, 2, 1))).toBe(61);
    const typo = new Date(2026, 6, 31);
    typo.setFullYear(26);
    expect(xlsxDate(typo)).toBeNull();
  });

  it("the header is bold and frozen, and spans merge", async () => {
    const { xml, styles } = await sheet(
      [
        [{ value: "Período", colSpan: 2, align: "center", fill: "#f2f2f2", border: true }, null],
        ["a", { value: 0.25, format: "0%" }]
      ],
      { headerRows: 1, widths: [undefined, 30] }
    );
    expect(xml).toContain('<pane ySplit="1" topLeftCell="A2"');
    expect(xml).toContain('<mergeCells count="1"><mergeCell ref="A1:B1"/></mergeCells>');
    expect(xml).toContain('<col min="1" max="1" width="8" customWidth="1"/>');
    expect(xml).toContain('<col min="2" max="2" width="30" customWidth="1"/>');
    expect(styles).toContain('<fgColor rgb="FFF2F2F2"/>');
    expect(styles).toMatch(/fontId="1" fillId="2" borderId="1".*horizontal="center"/);
    expect(styles).toContain('formatCode="0%"');
  });

  it("the covered cells carry the border of their merge", async () => {
    const { xml } = await sheet([
      [{ value: "x", border: true, colSpan: 2, rowSpan: 2 }, null, 1],
      [null, null, 2]
    ]);
    expect(xml).toMatch(
      /<c r="A1" s="1".*<c r="B1" s="1"\/><c r="C1"><v>1.*<c r="A2" s="1"\/><c r="B2" s="1"\/><c r="C2">/
    );
  });

  it("opens with no sheets, and without the browser's compression", async () => {
    vi.stubGlobal("CompressionStream", undefined);
    const files = unzip(await buildXlsx([]));
    expect(files["xl/workbook.xml"]).toContain('<sheet name="Hoja 1" sheetId="1"');
  });

  it("the same book gives the same bytes", async () => {
    const book = [{ rows: [["a", 1]] }];
    expect(await buildXlsx(book)).toEqual(await buildXlsx(book));
  });

  it("rejects more columns than Excel takes", async () => {
    await expect(sheet([Array.from({ length: 16_385 }, () => 1)])).rejects.toThrow(RangeError);
  });
});

it("sheet names fit Excel's rules without repeating", () => {
  expect(xlsxSheetNames(["a/b: [c]", "A B   C", undefined, "'x'", "z".repeat(40), "Z".repeat(40)])).toEqual([
    "a b   c",
    "A B   C (2)",
    "Hoja 3",
    "x",
    "z".repeat(31),
    `${"Z".repeat(27)} (2)`
  ]);
});

it("a cut or hidden character does not leave a name Excel rejects", () => {
  expect(xlsxSheetNames([`${"a".repeat(30)}'b`, "Sede", "Se\u0001de"])).toEqual([
    "a".repeat(30),
    "Sede",
    "Sede (2)"
  ]);
});

it("column letters", () => {
  expect([0, 25, 26, 701, 702, 16_383].map(xlsxColumn)).toEqual(["A", "Z", "AA", "ZZ", "AAA", "XFD"]);
});
