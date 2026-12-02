// Example: check the rules before a regulated step runs, instead of auditing afterwards.
//
//   node examples/check-before-step.mjs
//
// 1. A utility is about to disconnect an account. The check blocks it while a medical
//    certificate protects the household, and returns the reason and the citation.
// 2. A bank receives a Regulation E dispute. The check returns every deadline the
//    notice starts, so each one can be tracked from the first minute.
//
// This is a sketch of the pattern (evaluate first, then execute, block or escalate), not a
// production system. Your own policies, calendars and exceptions sit on top of it.

import { rule, clock } from "../lib/rules.mjs";
import { deadline, clockDeadline } from "../lib/deadline.mjs";

/** May a disconnection run today for this account? */
function mayDisconnect(account, today) {
  if (!account.medicalCertificate) return { decision: "execute" };
  const r = rule(`us.${account.state.toLowerCase()}.utility.medical-certificate`);
  const cert = account.medicalCertificate;
  const period = r.clocks.find((c) => c.id === (cert.chronic && r.clocks.some((x) => x.id === "certificate_period_chronic") ? "certificate_period_chronic" : "certificate_period"))
    ?? r.clocks.find((c) => c.id === "postponement");
  const protectedUntil = cert.until ?? deadline(cert.received, period.duration);
  if (today <= protectedUntil) {
    return {
      decision: "block",
      reason: `Medical certificate on file, protected until ${protectedUntil}.`,
      citation: period.citation,
      source: r.sources[0].url,
      next: "Offer a payment arrangement instead.",
    };
  }
  return { decision: "escalate", reason: `Certificate expired ${protectedUntil}. Check renewal and notice rules before disconnecting.`, citation: r.regulation.citation };
}

console.log("1. Disconnection check");
console.log(mayDisconnect({ state: "PA", medicalCertificate: { received: "2026-12-15" } }, "2027-01-05"));
console.log(mayDisconnect({ state: "OR", medicalCertificate: { received: "2026-03-01", chronic: true } }, "2027-01-05"));
console.log(mayDisconnect({ state: "MI" }, "2027-01-05"));

console.log("\n2. Regulation E dispute received 2026-12-21");
const regE = rule("us.cfpb.reg-e.error-resolution");
for (const id of ["investigate", "provisional_credit", "extended_investigation"]) {
  const c = clock(regE, id);
  console.log(`${clockDeadline(c, "2026-12-21")}  ${c.description} (${c.citation})`);
}
