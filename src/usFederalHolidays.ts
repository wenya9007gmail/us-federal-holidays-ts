export interface UsHolidayEntry {
  name: string;
  actualDate: string;
  observedDate: string;
}

const MS_PER_DAY = 86_400_000;

export function formatIsoUtc(utcMs: number): string {
  const d = new Date(utcMs);
  const y = String(d.getUTCFullYear()).padStart(4, "0");
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Strict YYYY-MM-DD parser that rejects calendar rollovers such as 2026-02-30.
 */
export function parseISODateStrict(value: string): { year: number; month: number; day: number; utcMs: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, utcMs: utc.getTime() };
}

function observedFixedUtc(year: number, month: number, day: number): { actual: string; observed: string } {
  const dt = new Date(Date.UTC(year, month - 1, day));
  const actual = formatIsoUtc(dt.getTime());
  const dow = dt.getUTCDay(); // 0 = Sun, 6 = Sat
  if (dow === 6) return { actual, observed: formatIsoUtc(dt.getTime() - MS_PER_DAY) };
  if (dow === 0) return { actual, observed: formatIsoUtc(dt.getTime() + MS_PER_DAY) };
  return { actual, observed: actual };
}

function nthWeekdayIso(year: number, month: number, weekday: number, nth: number): string {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const offset = (weekday - firstDow + 7) % 7;
  const day = 1 + offset + (nth - 1) * 7;
  return formatIsoUtc(Date.UTC(year, month - 1, day));
}

function lastWeekdayIso(year: number, month: number, weekday: number): string {
  const last = new Date(Date.UTC(year, month, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return formatIsoUtc(last.getTime() - offset * MS_PER_DAY);
}

/**
 * Returns US federal holidays for a given calendar year under OPM observance rules.
 * Note: Juneteenth is included starting in 2021. When Jan 1 falls on Saturday,
 * its observedDate is Dec 31 of the previous year.
 */
export function getUsFederalHolidays(year: number): UsHolidayEntry[] {
  const list: UsHolidayEntry[] = [];
  const pushFixed = (name: string, month: number, day: number) => {
    const r = observedFixedUtc(year, month, day);
    list.push({ name, actualDate: r.actual, observedDate: r.observed });
  };
  const pushFloating = (name: string, iso: string) => {
    list.push({ name, actualDate: iso, observedDate: iso });
  };

  pushFixed("New Year's Day", 1, 1);
  pushFloating("Martin Luther King Jr. Day", nthWeekdayIso(year, 1, 1, 3));
  pushFloating("Presidents' Day", nthWeekdayIso(year, 2, 1, 3));
  pushFloating("Memorial Day", lastWeekdayIso(year, 5, 1));
  if (year >= 2021) {
    pushFixed("Juneteenth National Independence Day", 6, 19);
  }
  pushFixed("Independence Day", 7, 4);
  pushFloating("Labor Day", nthWeekdayIso(year, 9, 1, 1));
  pushFloating("Columbus Day", nthWeekdayIso(year, 10, 1, 2));
  pushFixed("Veterans Day", 11, 11);
  pushFloating("Thanksgiving Day", nthWeekdayIso(year, 11, 4, 4));
  pushFixed("Christmas Day", 12, 25);

  return list;
}

/**
 * Counts Monday-Friday business days between two ISO dates, optionally excluding
 * observed US federal holidays. Checks endYear + 1 so a Saturday New Year's Day
 * observed on Dec 31 is not missed.
 */
export function countUsBusinessDays(
  startIso: string,
  endIso: string,
  options: { includeEndDate?: boolean; excludeFederalHolidays?: boolean } = {}
): {
  weekdays: number;
  weekends: number;
  holidays: number;
  businessDays: number;
} {
  const s = parseISODateStrict(startIso);
  const e = parseISODateStrict(endIso);
  if (!s || !e) {
    throw new Error("Invalid ISO date; expected strict YYYY-MM-DD.");
  }
  const includeEndDate = Boolean(options.includeEndDate);
  const excludeFederalHolidays = options.excludeFederalHolidays ?? true;

  const earlierMs = Math.min(s.utcMs, e.utcMs);
  const laterMs = Math.max(s.utcMs, e.utcMs);
  const totalDays = Math.round((laterMs - earlierMs) / MS_PER_DAY) + (includeEndDate ? 1 : 0);
  if (totalDays <= 0) return { weekdays: 0, weekends: 0, holidays: 0, businessDays: 0 };

  const startDow = new Date(earlierMs).getUTCDay();
  const fullWeeks = Math.floor(totalDays / 7);
  const rem = totalDays % 7;
  let weekdays = fullWeeks * 5;
  let weekends = fullWeeks * 2;
  for (let i = 0; i < rem; i++) {
    const dow = (startDow + i) % 7;
    if (dow === 0 || dow === 6) weekends += 1;
    else weekdays += 1;
  }

  let holidays = 0;
  if (excludeFederalHolidays) {
    const startYear = new Date(earlierMs).getUTCFullYear();
    const endYear = new Date(laterMs).getUTCFullYear();
    if (endYear - startYear > 200) {
      throw new Error("Holiday span capped at 200 years.");
    }
    const endBoundMs = includeEndDate ? laterMs : laterMs - MS_PER_DAY;
    const seen = new Set<string>();
    for (let y = startYear; y <= endYear + 1; y++) {
      for (const h of getUsFederalHolidays(y)) {
        if (seen.has(h.observedDate)) continue;
        const parsed = parseISODateStrict(h.observedDate);
        if (!parsed) continue;
        if (parsed.utcMs >= earlierMs && parsed.utcMs <= endBoundMs) {
          const dow = new Date(parsed.utcMs).getUTCDay();
          if (dow !== 0 && dow !== 6) {
            seen.add(h.observedDate);
            holidays += 1;
          }
        }
      }
    }
  }

  return {
    weekdays,
    weekends,
    holidays,
    businessDays: Math.max(0, weekdays - holidays),
  };
}
