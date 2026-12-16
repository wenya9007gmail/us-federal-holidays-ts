import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/us-federal-holidays-2020-2030.json"), "utf8"));

// 1. 2020 should have 10 holidays (before Juneteenth 2021)
assert.equal(data["2020"].length, 10, "2020 should have 10 federal holidays");
assert.equal(data["2021"].length, 11, "2021 should have 11 federal holidays");

// 2. 2021 Juneteenth (Sat June 19 -> observed Fri June 18)
const juneteenth2021 = data["2021"].find((h) => h.name.includes("Juneteenth"));
assert.equal(juneteenth2021.observedDate, "2021-06-18");

// 3. 2022 New Year's Day (Sat Jan 1 -> observed Fri 2021-12-31)
const nyd2022 = data["2022"].find((h) => h.name === "New Year's Day");
assert.equal(nyd2022.observedDate, "2021-12-31");

// 4. 2026 Independence Day (Sat July 4 -> observed Fri 2026-07-03)
const july4_2026 = data["2026"].find((h) => h.name === "Independence Day");
assert.equal(july4_2026.observedDate, "2026-07-03");

// 5. 2026 Thanksgiving (4th Thursday of Nov -> 2026-11-26)
const thx2026 = data["2026"].find((h) => h.name === "Thanksgiving Day");
assert.equal(thx2026.observedDate, "2026-11-26");

// 6. All observed dates must fall on Monday-Friday
for (const [year, list] of Object.entries(data)) {
  for (const item of list) {
    const [y, m, d] = item.observedDate.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    assert.ok(dow >= 1 && dow <= 5, `${year} ${item.name} observed ${item.observedDate} must be Mon-Fri`);
  }
}

console.log("PASS: us-federal-holidays-ts test vectors verified (2020-2030).");
