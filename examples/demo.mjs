// Run a real MCP client against the local stdio process.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const client = new Client({ name: "fjell-example", version: "1.0.0" });
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["dist/cli.js", "fixtures/ledger.json"],
    }),
  );
  console.log((await client.listTools()).tools.map((x) => x.name));
  console.log(
    (await client.callTool({ name: "fjell_transfer_plan", arguments: {} }))
      .structuredContent,
  );
} finally {
  await client.close();
}
