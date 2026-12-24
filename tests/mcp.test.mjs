import { test } from "node:test";
import { strict as a } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { service, serve, MAX_FRAME } from "../dist/index.js";
const f = JSON.parse(readFileSync("fixtures/ledger.json"));
const init = {
  jsonrpc: "2.0",
  method: "initialize",
  id: 0,
  params: {
    protocolVersion: "2025-11-25",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  },
};
const ready = { jsonrpc: "2.0", method: "notifications/initialized" };
const call = (name, args = {}) => ({
  jsonrpc: "2.0",
  id: "r",
  method: "tools/call",
  params: { name, arguments: args },
});
test("official MCP client handshake and read-only tools", async () => {
  const client = new Client({ name: "fixture-test", version: "1.0.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["dist/cli.js", "fixtures/drift.json"],
        stderr: "pipe",
      }),
    );
    const tools = (await client.listTools()).tools;
    a.equal(tools.length, 6);
    for (const t of tools) {
      a.equal(t.annotations.readOnlyHint, true);
      a.equal(t.annotations.destructiveHint, false);
      const r = await client.callTool({ name: t.name, arguments: {} });
      a.equal(r.isError, false);
      a.deepEqual(JSON.parse(r.content[0].text), r.structuredContent);
      a.doesNotMatch(
        JSON.stringify(r),
        /acct-7|North Pier|1250|2026-11|Travel/,
      );
      if (t.name === "fjell_doctor") a.equal(r.structuredContent.ok, false);
      if (t.name === "fjell_package_check")
        a.equal(r.structuredContent.available, false);
      if (t.name === "fjell_transfer_plan")
        a.equal(r.structuredContent.checks.transfer.conflicts, 1);
    }
    await a.rejects(
      client.callTool({ name: "fjell_doctor", arguments: { path: "other" } }),
    );
    await a.rejects(client.callTool({ name: "fjell_write", arguments: {} }));
  } finally {
    await client.close();
  }
});
test("fixed project, negotiation, readiness and exact argument checks", () => {
  const source = structuredClone(f);
  const server = service(source);
  source.items[0].label = "different";
  const x = (r) => server.handle(r);
  a.equal(x(null).error.code, -32600);
  a.equal(x(call("fjell_doctor")).error.code, -32002);
  a.equal(x({ ...init, params: {} }).error.code, -32602);
  a.equal(
    x({ ...init, params: { ...init.params, protocolVersion: "future" } }).result
      .protocolVersion,
    "2025-11-25",
  );
  a.equal(x(call("fjell_identity")).error.code, -32002);
  a.equal(x(ready), undefined);
  a.equal(x(init).error.code, -32600);
  a.equal(x({ ...call("fjell_doctor"), method: "ping" }).id, "r");
  a.equal(
    x({ ...call("fjell_doctor"), method: "resources/read" }).error.code,
    -32601,
  );
  a.equal(x(call("fjell_identity")).result.structuredContent.ok, true);
  a.equal(
    x(call("fjell_graph_explain")).result.structuredContent.checks.graph
      .maxRows,
    26,
  );
  a.equal(
    x(call("fjell_transfer_plan")).result.structuredContent.checks.transfer
      .create,
    5,
  );
  for (const params of [
    { path: "else" },
    { url: "else" },
    null,
    { query: {} },
    [],
    { items: [] },
  ]) {
    a.equal(x(call("fjell_doctor", params)).error.code, -32602);
  }
  a.equal(x(call("constructor")).error.code, -32602);
  const a1 = x(call("fjell_doctor"));
  a1.result.structuredContent.checks.identity.invalid = 20;
  a.equal(
    x(call("fjell_doctor")).result.structuredContent.checks.identity.invalid,
    0,
  );
});
test("bounded framing recovers on next line, even at split UTF-8 boundaries", async () => {
  const content = [
    JSON.stringify(init),
    JSON.stringify(ready),
    '{"id":1,"id":2}',
    "bad",
    "a".repeat(MAX_FRAME + 1),
    JSON.stringify({ ...call("fjell_doctor"), id: "☃" }),
  ].join("\r\n");
  const bytes = Buffer.from(content);
  async function* chunks() {
    for (let i = 0; i < bytes.length; i += 31) yield bytes.subarray(i, i + 31);
  }
  const responses = [];
  for await (const x of serve(f, chunks())) responses.push(JSON.parse(x));
  a.deepEqual(
    responses.map((r) => r.error?.code ?? r.id),
    [0, -32700, -32700, -32600, "☃"],
  );
});
test("no paths or project data in startup error", () => {
  const p = spawnSync(
    process.execPath,
    ["dist/cli.js", "customer-secret-file"],
    { encoding: "utf8" },
  );
  a.equal(p.status, 2);
  a.equal(p.stdout, "");
  a.doesNotMatch(p.stderr, /customer-secret/);
});

test("server version follows the package and malformed notifications do not advance the handshake", () => {
  const server = service(f);
  const hello = server.handle(init);
  a.equal(
    hello.result.serverInfo.version,
    JSON.parse(readFileSync("package.json", "utf8")).version,
  );
  a.equal(server.handle({ ...ready, params: [] }), undefined);
  a.equal(server.handle(call("fjell_doctor")).error.code, -32002);
  server.handle({ ...ready, params: { _meta: { "client/agent": true } } });
  a.equal(
    server.handle(call("fjell_doctor")).result.structuredContent.ok,
    true,
  );
  a.equal(
    server.handle({
      ...call("fjell_doctor"),
      params: { name: "fjell_doctor", _meta: [] },
    }).error.code,
    -32602,
  );
});
test("the 64 KiB payload limit excludes the entire line ending", async () => {
  const ping = JSON.stringify({ jsonrpc: "2.0", id: 77, method: "ping" });
  const exact = ping.padEnd(MAX_FRAME);
  async function* frames() {
    yield Buffer.from(exact + "\r");
    yield Buffer.from("\n" + exact + "\n" + exact + " \r\n" + ping);
  }
  const answers = [];
  for await (const line of serve(f, frames())) answers.push(JSON.parse(line));
  a.deepEqual(
    answers.map((x) => x.error?.code ?? x.id),
    [77, 77, -32600, 77],
  );
});
