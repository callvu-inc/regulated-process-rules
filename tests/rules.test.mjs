// Structural checks on every rule file: required fields, citations, sources and dates.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules } from "../lib/rules.mjs";

const rules = [...loadRules().values()];
const UNITS = new Set(["calendar_days", "business_days", "calendar_months"]);
const EXCLUDES = new Set(["saturday", "sunday", "us_federal_holiday"]);
const ISO = /^\d{4}-\d{2}-\d{2}$/;

test("the pack has rules", () => {
  assert.ok(rules.length >= 10);
});

for (const r of rules) {
  test(`${r.id}: required fields`, () => {
    for (const key of ["id", "title", "jurisdiction", "applies_to", "regulation", "clocks", "requirements", "sources", "last_verified"]) {
      assert.ok(r[key] !== undefined, `missing ${key}`);
    }
    assert.match(r.last_verified, ISO);
    assert.ok(r.regulation.citation.length > 0);
    assert.ok(["federal", "state"].includes(r.jurisdiction.level));
    if (r.jurisdiction.level === "state") assert.match(r.jurisdiction.state, /^[A-Z]{2}$/);
  });

  test(`${r.id}: every clock and requirement carries a citation`, () => {
    for (const c of r.clocks) {
      assert.ok(c.citation, `clock ${c.id} has no citation`);
      assert.ok(Number.isInteger(c.duration.amount) && c.duration.amount >= 0, `clock ${c.id} amount`);
      assert.ok(UNITS.has(c.duration.unit), `clock ${c.id} unit ${c.duration.unit}`);
      for (const e of c.duration.excludes ?? []) assert.ok(EXCLUDES.has(e), `clock ${c.id} exclude ${e}`);
      if (c.duration.unit === "business_days") assert.ok(c.duration.excludes?.length, `clock ${c.id} needs excludes`);
      assert.ok(c.starts || c.ends, `clock ${c.id} needs starts or ends`);
    }
    for (const q of r.requirements) assert.ok(q.citation, `requirement ${q.id} has no citation`);
    const ids = [...r.clocks, ...r.requirements].map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, "duplicate clock or requirement id");
  });

  test(`${r.id}: sources are official https links`, () => {
    assert.ok(r.sources.length > 0);
    for (const s of r.sources) {
      assert.ok(s.label);
      const host = new URL(s.url).hostname;
      assert.equal(new URL(s.url).protocol, "https:");
      assert.match(host, /(\.gov|\.us)$/, `${s.url} is not a government site`);
    }
  });
}

test("no em dashes anywhere in the repository", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const walk = (d) => readdirSync(d).flatMap((n) => {
    if (n === ".git" || n === "node_modules") return [];
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  for (const f of walk(root)) {
    assert.ok(!readFileSync(f, "utf8").includes(String.fromCharCode(0x2014)), `em dash in ${f}`);
  }
});
