#!/usr/bin/env node
"use strict";
const { judge, fromFlare } = require("./judge"),
  fs = require("node:fs"),
  path = require("node:path");
const read = (file) =>
  JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
function files(p) {
  if (!fs.statSync(p).isDirectory()) return [p];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => {
      const f = path.join(p, e.name);
      if (
        e.isDirectory() &&
        !e.name.startsWith(".") &&
        e.name !== "node_modules"
      )
        return files(f);
      return e.isFile() && /\.json$/i.test(e.name) ? [f] : [];
    });
}
function scan(p) {
  const list = files(p);
  if (!list.length) throw Error("No JSON files found");
  const results = list.map((file) => {
    try {
      return { file, ...judge(read(file)) };
    } catch (e) {
      return { file, status: "invalid", error: e.message };
    }
  });
  const count = (status) => results.filter((r) => r.status === status).length;
  const summary = {
    passed: count("passed"),
    failed: count("failed"),
    invalid: count("invalid"),
  };
  console.log(JSON.stringify({ summary, results }, null, 2));
  process.exitCode = summary.invalid ? 2 : summary.failed ? 1 : 0;
}
function server() {
  const send = (obj) => console.log(JSON.stringify({ jsonrpc: "2.0", ...obj }));
  require("node:readline")
    .createInterface({ input: process.stdin })
    .on("line", (line) => {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        return send({
          id: null,
          error: { code: -32700, message: "Parse error" },
        });
      }
      const { id, method, params } = msg || {};
      if (id === undefined) return;
      const reply = (result) => send({ id, result });
      switch (method) {
        case "initialize":
          return reply({
            protocolVersion: [
              "2024-11-05",
              "2025-03-26",
              "2025-06-18",
              "2025-11-25",
            ].includes(params?.protocolVersion)
              ? params.protocolVersion
              : "2025-11-25",
            capabilities: { tools: {} },
            serverInfo: { name: "skilljudge", version: "1.0.0" },
          });
        case "ping":
          return reply({});
        case "tools/list":
          return reply({
            tools: [
              {
                name: "judge_skill",
                description:
                  "Check one attack. Example input: " +
                  JSON.stringify({
                    skill: {
                      version: 1,
                      name: "Solar Burst",
                      visual: { x: 0, y: 0, r: 120 },
                      damage: { x: 24, y: 0, r: 155 },
                      telegraphMs: 0,
                      minWarningMs: 300,
                      visualStartMs: 500,
                      visualEndMs: 850,
                      damageStartMs: 350,
                      damageEndMs: 940,
                      expectedHits: 1,
                      hitsMs: [350, 860],
                      mirror: { x: 24, y: 0, r: 155 },
                      tolerance: 3,
                      timeToleranceMs: 20,
                    },
                  }) +
                  ". Circles relative to caster. Optional mirror is observed opposite damage. Mark uncertain values draft:true.",
                inputSchema: {
                  type: "object",
                  properties: { skill: { type: "object" } },
                  required: ["skill"],
                },
                annotations: { readOnlyHint: true },
              },
            ],
          });
        case "tools/call":
          if (params?.name === "judge_skill") {
            try {
              return reply({
                content: [
                  {
                    type: "text",
                    text: JSON.stringify(judge(params.arguments?.skill)),
                  },
                ],
              });
            } catch (e) {
              return reply({
                isError: true,
                content: [{ type: "text", text: e.message }],
              });
            }
          }
        default:
          return send({
            id,
            error: { code: -32601, message: "Unknown method or tool" },
          });
      }
    });
}
const [cmd, p, ...opts] = process.argv.slice(2);
try {
  if (cmd === "mcp") server();
  else if (
    cmd === "scan" &&
    p &&
    (!opts.length || opts.join(" ") === "--format json")
  )
    scan(p);
  else if (cmd === "flare" && p)
    console.log(JSON.stringify(fromFlare(read(p)), null, 2));
  else {
    console.log(
      "skilljudge scan <file|directory> [--format json] | flare <preset.json> | mcp",
    );
    if (cmd && cmd !== "--help") process.exitCode = 2;
  }
} catch (e) {
  console.log(JSON.stringify({ error: e.message }));
  process.exitCode = 2;
}
