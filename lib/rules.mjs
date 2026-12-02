// Load the rule pack from ./rules. Zero dependencies.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "rules");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : name.endsWith(".json") ? [path] : [];
  });
}

/** Every rule in the pack, keyed by id. */
export function loadRules(root = ROOT) {
  const rules = new Map();
  for (const file of walk(root)) {
    const rule = JSON.parse(readFileSync(file, "utf8"));
    if (rules.has(rule.id)) throw new Error(`Duplicate rule id ${rule.id}`);
    rules.set(rule.id, { ...rule, file });
  }
  return rules;
}

/** One rule by id, or throw. */
export function rule(id, root = ROOT) {
  const r = loadRules(root).get(id);
  if (!r) throw new Error(`No rule ${id}`);
  return r;
}

/** One clock in a rule by id, or throw. */
export function clock(ruleObj, clockId) {
  const c = ruleObj.clocks.find((x) => x.id === clockId);
  if (!c) throw new Error(`No clock ${clockId} in ${ruleObj.id}`);
  return c;
}
