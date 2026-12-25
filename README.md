[![Fjell MCP · Agent tools. Local checks for coding agents.](https://raw.githubusercontent.com/fjellgrunn/.github/852d51c72c2be6148576036a765d66b113c54f45/art/mcp.jpg)](https://getfjell.com/agents.html#portable)

[Field guide](https://getfjell.com/agents.html#portable) · [Library map](https://getfjell.com/architecture.html) · [For agents](https://getfjell.com/agents.html)

# Fjell MCP

> Give an agent the diagnostic counts from a chosen local report. Verify the tool output contains no customer records.

Give an agent six read-only [Model Context Protocol](https://modelcontextprotocol.io/)
tools over one precomputed [Fjell Doctor](https://github.com/fjellgrunn/doctor)
report. A local operator chooses a single bounded project file when starting
the server. The client receives counts and diagnostic guidance. No tool takes
a path, URL, record, query, account, credential or operation argument.

**Source release 0.1.0** · [Playbook](docs/playbooks.md) · [Agent guide](AGENTS.md)

## Try an actual client session

Node 22.14+ or 24 and npm. From a clean checkout run the following.

```sh
npm ci
npm test
npm run example
```

[The example](examples/demo.mjs) starts a child process over stdio with the
official MCP TypeScript SDK as the client. The SDK is a development dependency.
The stdio adapter has a small fixed method set. Configure your own client
with absolute paths after running `npm run build`.

```json
{
  "mcpServers": {
    "fjell-ledger": {
      "command": "node",
      "args": [
        "/absolute/path/to/mcp/dist/cli.js",
        "/absolute/path/to/mcp/fixtures/ledger.json"
      ]
    }
  }
}
```

## Ask focused questions

| Tool | Example question |
| --- | --- |
| `fjell_doctor` | Which checks ran, and what should I fix first? |
| `fjell_identity` | Could two keys collapse in a string-normalizing cache? |
| `fjell_transfer_plan` | How many records would be created or conflict? |
| `fjell_contracts` | Do the API answers agree with the business contract? |
| `fjell_graph_explain` | What is the maximum number of reads for this selection? |
| `fjell_package_check` | Does the supplied lock show conflicting Fjell installations? |

Use `{}` for every tool. Read `structuredContent.available` before interpreting
`ok`. An absent optional input is unavailable. Diagnostic findings are normal
tool results and can make `ok` false. A successful protocol exchange does
not imply that the project passed. A report is a snapshot taken at startup.
Restart with a newly reviewed project to refresh it.

## Boundaries

This server implements a stdio subset of MCP including initialization,
notifications, ping, tool discovery and calls. It negotiates protocol versions
from 2024-11-05 through 2025-11-25. Input is newline-delimited JSON-RPC 2.0
with a 64 KiB maximum payload per line. Both LF and CRLF line endings are accepted. Startup JSON is bounded
to 8 MiB and 64 container levels. Duplicate keys and unsafe numeric tokens
are rejected. Keep stdout dedicated to protocol messages. No HTTP listener,
filesystem discovery, storage access after initialization, remote requests
or write operations are provided. Use separate processes for distinct
audiences. Counts can be sensitive. Provide an authorized, minimized project.

Synthetic fixtures derive from
[example-team](https://github.com/fjellgrunn/example-team/tree/785acd728d555d5a5e91841f5bb22b3ba64e72cc/fixtures)
under Apache-2.0.
