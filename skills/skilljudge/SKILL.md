---
name: skilljudge
description: Audit circular 2D skill telegraphs, damage reach, hit timing, mirrored attacks and hit counts from SkillJudge JSON or SkillFlare timing presets. Use for Unity, Godot and Unreal attack QA, not VFX generation.
---

Locate cli.js beside this file after installation, or two directories above in the source tree. Use absolute paths with Node 20+. Read examples/clean.json beside the CLI for the full format.

- Run `node "<cli.js>" scan "<attack.json or attack-only directory>" --format json`. Exit 0 passed, 1 findings, 2 invalid input or I/O. Inspect all results even on nonzero exit. Never scan an entire unrelated project by default.
- For SkillFlare, run `node "<cli.js>" flare "<preset.json>"` and keep the result as a separate draft. Only duration is inferred. Engine exporters also create drafts. Keep draft true until the authored visual region, actual damage, timing, tolerances and hit evidence are verified. Never assume missing hits or invent an opposite pose.
- Use caster-relative circles in the same units, +Y up. Compare against one stationary target in range throughout one cast. Hits are milliseconds in [damageStartMs,damageEndMs). Mirror is the observed damage circle facing the other way across x=0.
- Report file, issue codes, actual vs target, skipped mirror checks and evidence limitations. Confirm intent before changing design targets or tolerances. When edits are authorized, fix the source, re-export and rescan. Do not claim a runtime test from static data.
