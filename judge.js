"use strict";
// Shared by the offline page, CLI and MCP. All times are milliseconds.
function judge(s) {
  const check = (ok, key) => {
    if (!ok) throw new Error("Invalid " + key);
  };
  const num = (v, key, min = 0) =>
    check(Number.isFinite(v) && v >= min && v <= 1e9, key);
  check(s?.version === 1, "version (expected 1)");
  check(typeof s.name === "string" && s.name.trim().length, "name");
  check(s.draft === undefined || typeof s.draft === "boolean", "draft");
  for (const k of [
    "tolerance",
    "timeToleranceMs",
    "telegraphMs",
    "minWarningMs",
    "visualStartMs",
    "visualEndMs",
    "damageStartMs",
    "damageEndMs",
  ])
    num(s[k], k);
  for (const k of ["visual", "damage", ...("mirror" in s ? ["mirror"] : [])]) {
    const a = s[k];
    for (const axis of ["x", "y"]) num(a?.[axis], k + "." + axis, -1e9);
    num(a.r, k + ".r", 0.000001);
  }
  for (const k of ["visual", "damage"])
    check(s[k + "EndMs"] > s[k + "StartMs"], k + " duration");
  check(
    Number.isSafeInteger(s.expectedHits) && s.expectedHits > 0,
    "expectedHits",
  );
  check(Array.isArray(s.hitsMs), "hitsMs");
  s.hitsMs.forEach((v, i) => num(v, "hitsMs[" + i + "]"));
  const issues = [],
    add = (code, actual, expected, unit) =>
      issues.push({ code, actual, expected, unit });
  const v = s.visual,
    d = s.damage,
    m = s.mirror;
  const offset = Math.hypot(d.x - v.x, d.y - v.y);
  const outside = offset + d.r - v.r,
    inside = offset + v.r - d.r;
  if (s.draft) add("UNCONFIRMED", "draft", "verified inputs", "state");
  if (outside > s.tolerance) add("OUTSIDE", outside, s.tolerance, "units max");
  if (inside > s.tolerance) add("UNCOVERED", inside, s.tolerance, "units max");
  if (m) {
    const error = Math.hypot(m.x + d.x, m.y - d.y) + Math.abs(m.r - d.r);
    if (error > s.tolerance) add("MIRROR", error, s.tolerance, "units max");
  }
  const start = s.damageStartMs - s.visualStartMs;
  if (Math.abs(start) > s.timeToleranceMs)
    add(start < 0 ? "EARLY" : "LATE", s.damageStartMs, s.visualStartMs, "ms");
  const end = s.damageEndMs - s.visualEndMs;
  if (Math.abs(end) > s.timeToleranceMs)
    add(end > 0 ? "LINGER" : "SHORT", s.damageEndMs, s.visualEndMs, "ms");
  const warning = s.damageStartMs - s.telegraphMs;
  if (warning < s.minWarningMs)
    add("WARNING", warning, s.minWarningMs, "ms min");
  if (s.hitsMs.length !== s.expectedHits)
    add("COUNT", s.hitsMs.length, s.expectedHits, "hits");
  const stray = s.hitsMs.filter(
    (t) => t < s.damageStartMs || t >= s.damageEndMs,
  );
  if (stray.length)
    add("STRAY", stray, [s.damageStartMs, s.damageEndMs], "ms [start,end)");
  return {
    name: s.name,
    status: issues.length ? "failed" : "passed",
    mirrorChecked: !!m,
    issues,
  };
}
function fromFlare(f) {
  if (
    !Number.isSafeInteger(f?.frames) ||
    f.frames < 1 ||
    !Number.isFinite(f.fps) ||
    f.fps <= 0 ||
    !(f.id || Array.isArray(f.layers))
  )
    throw Error("Expected SkillFlare frames, fps and id/layers");
  const duration = (f.frames * 1000) / f.fps;
  const circle = { x: 0, y: 0, r: 100 };
  return {
    version: 1,
    name: String(f.id || "SkillFlare"),
    draft: true,
    visual: circle,
    damage: { ...circle },
    telegraphMs: 0,
    minWarningMs: 0,
    visualStartMs: 0,
    visualEndMs: duration,
    damageStartMs: 0,
    damageEndMs: duration,
    expectedHits: 1,
    hitsMs: [],
    tolerance: 0,
    timeToleranceMs: 0,
  };
}
if (typeof module !== "undefined") module.exports = { judge, fromFlare };
