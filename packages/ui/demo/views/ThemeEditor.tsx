import { useEffect, useId, useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import {
  KapiAlert,
  KapiBadge,
  KapiButton,
  KapiSegmented,
  KapiTextarea,
  downloadBlob,
  useKapiTheme,
  type KapiThemeColors
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import {
  buildContrastReport,
  COLOR_FIELDS,
  CONTRAST_TOKENS,
  defaultColors,
  defaultRadii,
  FONT_OPTIONS,
  formatRatio,
  parseThemeJson,
  RADIUS_FIELDS,
  radiusPreset,
  serializeTheme,
  toInputHex,
  tokenLabel,
  type ColorKey,
  type ContrastReport,
  type RadiusKey
} from "./themeEditorLogic";
import { resolveTokenColors, type ResolveTokenColors } from "./resolveTokenColors";
import "./theme-editor.css";

const ContrastReportView = ({ report }: { report: ContrastReport }) => {
  if (report.status === "pending") {
    return <p className="demo-theme__note">Midiendo contraste…</p>;
  }
  if (report.status === "unavailable") {
    return (
      <KapiAlert variant="warning" title="No se pudo medir el contraste">
        Este entorno no calcula los colores finales, así que no hay medición. Esto no significa que el tema se
        lea bien.
      </KapiAlert>
    );
  }
  const { failures, unmeasured } = report;
  const partial =
    unmeasured > 0 ? ` ${unmeasured} colores no se pudieron medir y no están incluidos en este informe.` : "";
  return (
    <div className="demo-theme__report">
      {failures.length === 0 ? (
        <KapiAlert variant={unmeasured > 0 ? "info" : "success"} title="Sin fallos de contraste">
          Todos los pares medidos llegan al mínimo de 4,5:1.{partial}
        </KapiAlert>
      ) : (
        <KapiAlert
          variant="warning"
          title={`${failures.length} ${failures.length === 1 ? "par no llega" : "pares no llegan"} a 4,5:1`}
        >
          Estos textos pueden costar leerse con el tema actual.{partial}
        </KapiAlert>
      )}
      {failures.length > 0 && (
        <ul className="demo-theme__failures" aria-label="Pares que no cumplen el contraste">
          {failures.map((f) => (
            <li key={`${f.foreground}|${f.background}`}>
              <strong>No cumple:</strong> {tokenLabel(f.foreground)} sobre {tokenLabel(f.background)},{" "}
              {formatRatio(f.ratio)}:1 (mínimo {String(f.threshold).replace(".", ",")}:1)
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/**
 * Theme editor: nine colors, the font, four radius knobs, a live preview, a contrast report and JSON export/import.
 *
 * Two rules here look like duplication and are not, so do not "simplify" them:
 *  - The brand color has ONE place in the UI: the `primary` control. It writes `customTheme.primary`
 *    and clears the accent (`setAccent(null)`). The accent and `customTheme.primary` are two stores
 *    for the same datum and `customTheme` wins, so a surviving accent would be dead state that
 *    comes back when the theme is reset.
 *  - The font has ONE store: `setFont`. The editor never writes `customTheme.font` (it even drops
 *    one it finds), and an imported `font` goes through `setFont`. That way the selector and the
 *    theme can never contradict each other.
 */
export const ThemeEditor = ({
  resolveColors = resolveTokenColors
}: {
  resolveColors?: ResolveTokenColors;
}) => {
  const {
    theme,
    accent,
    setAccent,
    customTheme,
    setCustomTheme,
    radii,
    setRadii,
    font,
    setFont,
    fontChosen
  } = useKapiTheme();
  const hostRef = useRef<HTMLDivElement>(null);
  const fontLabelId = useId();
  const [report, setReport] = useState<ContrastReport>({ status: "pending" });
  const [json, setJson] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importNote, setImportNote] = useState<string | null>(null);

  // Measured after paint, and again whenever anything that can change a color changes. It reads
  // what the browser computed (see `resolveTokenColors`), not what we declared.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setReport(buildContrastReport(resolveColors(host, CONTRAST_TOKENS)));
  }, [theme, accent, customTheme, resolveColors]);

  const defaults = defaultColors(theme);
  const shown = (key: ColorKey): string =>
    toInputHex(customTheme[key] ?? (key === "primary" ? accent : undefined), defaults[key]);
  const isSet = (key: ColorKey): boolean => Boolean(customTheme[key] || (key === "primary" && accent));
  const hasTheme = COLOR_FIELDS.some((f) => isSet(f.key));

  const radiusDefaults = defaultRadii();
  const hasRadii = RADIUS_FIELDS.some((f) => Boolean(radii[f.key]));
  const setRadius = (key: RadiusKey, value: string) => setRadii({ ...radii, [key]: value });

  // `font` is dropped from whatever is stored: the font lives in `setFont` (see above).
  const writeColors = (colors: KapiThemeColors) => {
    const { font: _font, ...rest } = colors;
    setCustomTheme(rest);
  };

  const setColor = (key: ColorKey, value: string) => {
    writeColors({ ...customTheme, [key]: value });
    if (key === "primary") setAccent(null);
  };

  const reset = () => {
    setCustomTheme(null);
    setAccent(null);
    setImportError(null);
    setImportNote(null);
  };

  const resetRadii = () => {
    setRadii(null);
    setImportError(null);
    setImportNote(null);
  };

  const exportTheme = () => {
    setJson(serializeTheme(customTheme, fontChosen ? font : null, radii));
    setImportError(null);
    setImportNote(null);
  };

  const download = () => {
    downloadBlob(
      new Blob([serializeTheme(customTheme, fontChosen ? font : null, radii)], { type: "application/json" }),
      "kapi-tema.json"
    );
  };

  const importTheme = () => {
    const parsed = parseThemeJson(json);
    if (!parsed.ok) {
      setImportError(parsed.error);
      setImportNote(null);
      return;
    }
    // An import replaces the whole theme, so the accent goes too (one place for the brand color).
    writeColors(parsed.colors);
    setAccent(null);
    setRadii(parsed.radii);
    if (parsed.font) setFont(parsed.font);
    setImportError(null);
    setImportNote(
      parsed.ignored.length
        ? `Tema importado. Se ignoraron: ${parsed.ignored.join(", ")}.`
        : "Tema importado."
    );
  };

  return (
    <div ref={hostRef} className="demo-theme">
      <DemoCard title="Colores del tema">
        <p className="demo-theme__note">
          Nueve colores y la tipografía definen el tema completo; el resto se deriva de ellos. El color de
          marca reemplaza al antiguo acento. Se guardan en el navegador.
        </p>
        <div className="demo-theme__grid">
          {COLOR_FIELDS.map((field) => (
            <ColorControl
              key={field.key}
              label={field.label}
              value={shown(field.key)}
              isDefault={!isSet(field.key)}
              onChange={(value) => setColor(field.key, value)}
            />
          ))}
        </div>
        <div className="kapi-field" role="group" aria-labelledby={fontLabelId}>
          <span id={fontLabelId} className="demo-theme__label">
            Tipografía
          </span>
          <div className="kapi-cluster">
            {FONT_OPTIONS.map((option) => (
              <KapiButton
                key={option.key}
                variant={font === option.key ? "primary" : "default"}
                aria-pressed={font === option.key}
                onClick={() => setFont(option.key)}
              >
                {option.label}
              </KapiButton>
            ))}
          </div>
        </div>
        <div className="kapi-cluster">
          <KapiButton
            variant="ghost"
            icon={<RotateCcw size={15} strokeWidth={2} />}
            disabled={!hasTheme}
            onClick={reset}
          >
            Restablecer colores
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="Radios del tema">
        <p className="demo-theme__note">
          Cuatro perillas definen todas las esquinas: los controles, las cajas y las superficies escalan por
          separado, así que unos controles en pastilla no vuelven redondas las tarjetas, ni las tablas, ni las
          casillas.
        </p>
        <div className="demo-theme__grid">
          {RADIUS_FIELDS.map((field) => {
            const current = radii[field.key] ?? radiusDefaults[field.key];
            return (
              <div key={field.key} className="kapi-field">
                <span className="demo-theme__label">{field.label}</span>
                <KapiSegmented
                  aria-label={`Radio de ${field.label.toLowerCase()}`}
                  items={field.presets.map((p) => ({ id: p.value, label: p.label }))}
                  value={current}
                  onChange={(value) => setRadius(field.key, value)}
                />
                <span className="demo-theme__note">
                  {field.help} {current}
                  {radii[field.key] ? "" : ", por defecto"}
                  {radiusPreset(field.key, current) ? "" : ": no coincide con ningún preset"}.
                </span>
              </div>
            );
          })}
        </div>
        <div className="kapi-cluster">
          <KapiButton
            variant="ghost"
            icon={<RotateCcw size={15} strokeWidth={2} />}
            disabled={!hasRadii}
            onClick={resetRadii}
          >
            Restablecer radios
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="Vista previa">
        <div className="demo-theme__preview" role="group" aria-label="Vista previa del tema">
          <div className="demo-theme__surface">
            <p className="demo-theme__sample" style={{ color: "var(--kapi-ink)", fontWeight: 700 }}>
              El veloz murciélago hindú comía feliz cardillo y kiwi.
            </p>
            <p className="demo-theme__sample" style={{ color: "var(--kapi-ink-2)" }}>
              Texto secundario de una tarjeta.
            </p>
            <p className="demo-theme__sample" style={{ color: "var(--kapi-muted)" }}>
              Texto atenuado: subtítulos y ayudas.
            </p>
            <div className="kapi-cluster">
              <KapiBadge variant="success">Éxito</KapiBadge>
              <KapiBadge variant="info">Información</KapiBadge>
              <KapiBadge variant="warning">Advertencia</KapiBadge>
              <KapiBadge variant="danger">Peligro</KapiBadge>
            </div>
            <div className="kapi-cluster">
              <KapiBadge variant="success" tone="solid">
                Éxito
              </KapiBadge>
              <KapiBadge variant="info" tone="solid">
                Información
              </KapiBadge>
              <KapiBadge variant="warning" tone="solid">
                Advertencia
              </KapiBadge>
              <KapiBadge variant="danger" tone="solid">
                Peligro
              </KapiBadge>
            </div>
            <div className="kapi-cluster">
              <KapiButton variant="primary">Primario</KapiButton>
              <KapiButton>Secundario</KapiButton>
              <KapiButton variant="success">Éxito</KapiButton>
              <KapiButton variant="danger">Peligro</KapiButton>
            </div>
          </div>
        </div>
      </DemoCard>

      <DemoCard title="Contraste">
        <ContrastReportView report={report} />
      </DemoCard>

      <DemoCard title="Exportar e importar">
        <KapiTextarea
          label="Tema en JSON"
          help={
            importError ?? "Exporta para ver el tema actual; pega un JSON y pulsa Importar para aplicarlo."
          }
          {...(importError ? { status: "err" as const } : {})}
          rows={7}
          spellCheck={false}
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
        {importNote && (
          <p role="status" className="demo-theme__note">
            {importNote}
          </p>
        )}
        <div className="kapi-cluster">
          <KapiButton onClick={exportTheme}>Exportar</KapiButton>
          <KapiButton icon={<Download size={16} strokeWidth={2} />} onClick={download}>
            Descargar .json
          </KapiButton>
          <KapiButton
            variant="primary"
            icon={<Upload size={16} strokeWidth={2} />}
            disabled={!json.trim()}
            onClick={importTheme}
          >
            Importar
          </KapiButton>
        </div>
      </DemoCard>
    </div>
  );
};

const ColorControl = ({
  label,
  value,
  isDefault,
  onChange
}: {
  label: string;
  value: string;
  isDefault: boolean;
  onChange: (value: string) => void;
}) => {
  const id = useId();
  return (
    <div className="kapi-field">
      <label htmlFor={id}>{label}</label>
      <div className="kapi-cluster">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} />
        <code>{value}</code>
        {isDefault && <span className="demo-theme__note">por defecto</span>}
      </div>
    </div>
  );
};
