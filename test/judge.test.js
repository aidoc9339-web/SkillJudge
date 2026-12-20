const test = require("node:test"),
  assert = require("node:assert/strict"),
  { spawnSync } = require("node:child_process");
const { judge, fromFlare } = require("../judge"),
  clean = require("../examples/clean.json");
const run = (args, input) =>
  spawnSync(process.execPath, ["cli.js", ...args], { encoding: "utf8", input });
const codes = (changes) =>
  judge({ ...clean, ...changes }).issues.map((i) => i.code);
test("clean and skipped mirror", () => {
  assert.deepEqual(codes({}), []);
  const { mirror, ...a } = clean;
  assert.equal(judge(a).mirrorChecked, false);
});
test("offset + radius and opposite pose", () =>
  assert.deepEqual(codes({ damage: { x: 5, y: 0, r: 120 } }), [
    "OUTSIDE",
    "UNCOVERED",
    "MIRROR",
  ]));
test("tolerance inclusive", () =>
  assert.deepEqual(
    codes({ damage: { x: 3, y: 0, r: 120 }, damageStartMs: 480 }),
    [],
  ));
test("signed mirror and early warning", () =>
  assert.deepEqual(
    codes({
      visual: { x: 5, y: 1, r: 120 },
      damage: { x: 5, y: 1, r: 120 },
      mirror: { x: -5, y: 1, r: 120 },
      telegraphMs: 220,
    }),
    ["WARNING"],
  ));
test("half-open window", () =>
  assert.deepEqual(codes({ hitsMs: [500, 850] }), ["COUNT", "STRAY"]));
test("late and short", () =>
  assert.deepEqual(
    codes({ damageStartMs: 580, damageEndMs: 810, hitsMs: [580] }),
    ["LATE", "SHORT"],
  ));
test("unverified never green", () =>
  assert.deepEqual(codes({ draft: true }), ["UNCONFIRMED"]));
test("bad values", () => {
  for (const bad of [
    { damage: null },
    { damageEndMs: 500 },
    { hitsMs: ["0"] },
    { draft: 1 },
    { tolerance: -1 },
    { name: " " },
    { expectedHits: 1.2 },
  ])
    assert.throws(() => codes(bad));
});
test("flare timing only", () => {
  const a = fromFlare({ frames: 24, fps: 20, id: "blade" });
  assert.equal(a.visualEndMs, 1200);
  assert.equal(judge(a).status, "failed");
  assert.throws(() => fromFlare({}));
});
test("scan and exit status", () => {
  const r = run(["scan", "examples", "--format", "json"]);
  assert.equal(r.status, 1);
  const data = JSON.parse(r.stdout);
  assert.deepEqual(data.summary, { passed: 1, failed: 1, invalid: 0 });
  assert.deepEqual(
    data.results[0].issues.map((i) => i.code),
    ["OUTSIDE", "MIRROR", "EARLY", "LINGER", "COUNT"],
  );
  assert.equal(run(["scan", "examples/clean.json"]).status, 0);
  assert.equal(run(["scan", "package.json"]).status, 2);
  assert.equal(run(["scan", "absent"]).status, 2);
});
test("MCP stdio handshake and calls", () => {
  const requests = [
    { method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { method: "tools/list" },
    ...[clean, {}].map((skill) => ({
      method: "tools/call",
      params: { name: "judge_skill", arguments: { skill } },
    })),
  ];
  const r = run(
    ["mcp"],
    requests
      .map((m, id) => JSON.stringify({ id, jsonrpc: "2.0", ...m }))
      .join("\n") + "\n",
  );
  const out = r.stdout
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line).result);
  assert.equal(out[0].protocolVersion, "2025-06-18");
  assert.equal(out[1].tools[0].name, "judge_skill");
  assert.equal(JSON.parse(out[2].content[0].text).status, "passed");
  assert.equal(out[3].isError, true);
});
