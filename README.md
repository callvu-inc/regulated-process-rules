# Regulated process rules

US regulatory deadlines and requirements for regulated customer processes, as structured data. Every clock and requirement carries its official citation, and every rule links to the government source it comes from.

It exists because the hardest part of automating a regulated process, by people or by AI agents, is knowing exactly which rule applies, when its clock starts and what must happen before a step may run. These rules are public, but they are scattered across the eCFR, the Federal Register and state codes. This repository puts them in one machine-readable place.

Maintained by [Callvu](https://callvu.com), the Completion and Compliance Layer for regulated processes.

## What is in it

| Rule | Citation | Clocks |
|---|---|---|
| [Regulation E error resolution](rules/federal/reg-e-error-resolution.json) | 12 CFR 1005.11 | 60-day notice window, 10 business days to investigate, provisional credit, 45 or 90 days, results within 3 business days |
| [TRID changed circumstance and Closing Disclosure](rules/federal/trid-changed-circumstance.json) | 12 CFR 1026.19(e), (f) | Revised Loan Estimate within 3 business days, received 4 business days before closing, Closing Disclosure 3 business days before closing |
| [Regulation X loss mitigation](rules/federal/reg-x-loss-mitigation.json) | 12 CFR 1024.41 | Acknowledge within 5 days, evaluate within 30 days, 14-day appeal, 120-day delinquency before first filing |
| [FCC SIM swap and port-out fraud](rules/federal/fcc-sim-swap-port-out.json) | 47 CFR 64.2010(h), 52.37 | Secure authentication before SIM change or port-out, immediate notice; compliance from December 17 and 18, 2026 |
| [CMS informed consent before surgery](rules/federal/cms-surgical-informed-consent.json) | 42 CFR 482.51(b)(2) | Executed consent in the chart before surgery, except in emergencies |
| Utility medical certificates: [Pennsylvania](rules/state/utility-medical-certificate/pa.json), [Michigan](rules/state/utility-medical-certificate/mi.json), [Minnesota](rules/state/utility-medical-certificate/mn.json), [Massachusetts](rules/state/utility-medical-certificate/ma.json), [Oregon](rules/state/utility-medical-certificate/or.json) | State codes | How long a certificate blocks disconnection, written confirmation windows, renewals |

Each file follows [schema/rule.schema.json](schema/rule.schema.json): what the rule applies to, its day definitions (business days differ by regulation), its clocks, its requirements, its sources and the date it was last verified.

## Use it

Node 20 or later, no dependencies. Install with `npm install @callvu/regulated-process-rules`, or clone this repository.

```js
import { rule, clock } from "./lib/rules.mjs";
import { clockDeadline } from "./lib/deadline.mjs";

const regE = rule("us.cfpb.reg-e.error-resolution");
clockDeadline(clock(regE, "investigate"), "2026-12-21"); // "2027-01-06": skips Christmas and New Year's Day
```

```sh
npm test          # worked deadlines and structural checks for every rule
npm run example   # check the rules before a step runs: block a disconnection, list a dispute's deadlines
```

Business-day clocks use the US federal holiday calendar in [lib/holidays.mjs](lib/holidays.mjs) by default. Pass your own calendar when your offices keep different days.

## The pattern: check before the step, not after

Most compliance is checked after the work is done, and exceptions are fixed by hand. The [example](examples/check-before-step.mjs) shows the other way round: before a step runs, evaluate it against the rule, then execute, block with the reason and citation, or escalate to a person. That matters most when an AI agent starts the work, because an agent that acts first and is audited later will be compliant most of the time, not every time.

For more on how this works in production, see [runtime enforcement](https://callvu.com/platform/runtime-enforcement) and the [questions buyers ask](https://callvu.com/questions). AI agents can query Callvu directly over MCP at `https://agents.callvu.com/mcp`.

## Accuracy

Each rule records the date it was last checked against its official source (`last_verified`). Rules change: Oregon amended its medical certificate rule effective December 30, 2025, and the CFPB has proposed changes to Regulation X loss mitigation that were not final when this was published. Always confirm against the linked source.

This is not legal advice. It summarizes public regulations to help teams build and test processes; your counsel decides how they apply to you.

Found an error or a rule that changed? Open an issue with the citation.

## License

Rule data (`rules/`, `schema/`): [CC BY 4.0](LICENSE-DATA). Reuse it, with attribution to Callvu, Inc.
Code (`lib/`, `tests/`, `examples/`): [MIT](LICENSE).
