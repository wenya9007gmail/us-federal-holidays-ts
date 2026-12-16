# us-federal-holidays-ts

Zero-dependency TypeScript implementation and 2020–2030 reference test vectors for observed US federal holidays and Monday–Friday business day counting.

Built as the open reference ruleset behind [Days Since Lab](https://daysincecalculator.com/) ([Workdays Since Calculator](https://daysincecalculator.com/workdays-since-calculator/)).

## What this covers

- **All 11 US federal holidays** under OPM observance rules (Saturday shifts back to Friday; Sunday shifts forward to Monday)
- **Historical Juneteenth cutoff**: included starting in `2021` only
- **Year-boundary observance**: checks `year + 1` so a Saturday New Year's Day (such as `2022-01-01`) is counted on `2021-12-31`
- **Strict UTC date parsing**: rejects JavaScript rollovers like `2026-02-30` instead of silently shifting to `2026-03-02`

## Known scope limits

- Covers **US federal holidays only** (does not include state-specific holidays, NYSE market holidays, or UK/EU bank holidays).
- `countUsBusinessDays` caps holiday scanning at 200-year spans to avoid excessive loops on accidental inputs.

## 2026 Observed US Federal Holidays

| Holiday | Actual Date | Observed Date |
| :--- | :---: | :---: |
| New Year's Day | `2026-01-01` | `2026-01-01` |
| Martin Luther King Jr. Day | `2026-01-19` | `2026-01-19` |
| Presidents' Day | `2026-02-16` | `2026-02-16` |
| Memorial Day | `2026-05-25` | `2026-05-25` |
| Juneteenth National Independence Day | `2026-06-19` | `2026-06-19` |
| Independence Day | `2026-07-04` | `2026-07-03` |
| Labor Day | `2026-09-07` | `2026-09-07` |
| Columbus Day | `2026-10-12` | `2026-10-12` |
| Veterans Day | `2026-11-11` | `2026-11-11` |
| Thanksgiving Day | `2026-11-26` | `2026-11-26` |
| Christmas Day | `2026-12-25` | `2026-12-25` |

## Usage

Copy `src/usFederalHolidays.ts` directly into any TypeScript project:

```ts
import { getUsFederalHolidays, countUsBusinessDays } from "./src/usFederalHolidays";

// Inspect observed holidays for 2026 (July 4 is Saturday -> observed Friday July 3)
const holidays2026 = getUsFederalHolidays(2026);

// Count business days excluding US federal holidays
const span = countUsBusinessDays("2026-07-01", "2026-07-06", {
  includeEndDate: true,
  excludeFederalHolidays: true,
});
// -> { weekdays: 4, weekends: 2, holidays: 1, businessDays: 3 }
```

## Verify locally

Requires Node.js 22+ (runs the verification script directly without npm dependencies):

```bash
node test/verify.mjs
```

## Interactive browser demo

- Live workday counter: [daysincecalculator.com/workdays-since-calculator/](https://daysincecalculator.com/workdays-since-calculator/)
- Full date-math notes: [daysincecalculator.com/days-since-date-guide/](https://daysincecalculator.com/days-since-date-guide/)

## License

MIT
