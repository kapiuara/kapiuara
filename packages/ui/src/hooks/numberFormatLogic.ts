// Single source for the counters a control shows next to a label (`count` of KapiTabs and
// KapiSegmented). Spanish groups thousands only from five digits up (CLDR's
// `minimumGroupingDigits: 2`, matching the RAE): 4760 stays "4760" and 14760 becomes "14.760".
// Printing the number raw is therefore right for four digits and wrong above them, which is the
// bug this closes. Same cached-formatter shape as `formatFileSize` in `downloadLogic.ts`.

const countFormatters = new Map<string, Intl.NumberFormat>();
const countFormatterFor = (locale: string) => {
  let f = countFormatters.get(locale);
  if (!f) {
    f = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    countFormatters.set(locale, f);
  }
  return f;
};

/**
 * Counter shown beside a label: `14760` → "14.760" in Spanish, while `4760` stays "4760" because
 * Spanish does not group four digits. Rounds to an integer, so a fractional count never leaks
 * decimals into a badge. `NaN` or infinite → "" (the caller renders nothing rather than "NaN").
 */
export const formatCount = (value: number, locale = "es"): string =>
  Number.isFinite(value) ? countFormatterFor(locale).format(Math.round(value)) : "";

const valueFormatters = new Map<string, Intl.NumberFormat>();
const valueFormatterFor = (locale: string) => {
  let f = valueFormatters.get(locale);
  if (!f) {
    f = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
    valueFormatters.set(locale, f);
  }
  return f;
};

/**
 * A data value shown in full, for a table cell or a readout: `1240` → "1240" and `1240000` →
 * "1.240.000", keeping up to three decimals. It is NOT the axis formatter: an axis abbreviates
 * (`1,2 k`) because a label competes for room, while a table is where the exact number is read.
 * `NaN` or infinite → "" (the caller renders nothing rather than "NaN").
 */
export const formatDataValue = (value: number, locale = "es"): string =>
  Number.isFinite(value) ? valueFormatterFor(locale).format(value) : "";
