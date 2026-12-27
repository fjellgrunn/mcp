# Fjell Doctor MCP server

This local [Model Context Protocol](https://modelcontextprotocol.io/) server exposes six read-only checks from a [Fjell Doctor](https://github.com/fjellgrunn/doctor) report. It reads one JSON project at startup. The client receives diagnostic codes and counts over stdio.

The operator chooses the project file. Each tool takes an empty object (`{}`) and cannot select another file, issue a query or update a record. For live application data, see [Application MCP](https://github.com/fjellgrunn/application-mcp).

[Run a diagnostic check](https://getfjell.com/agents.html#portable) · [API reference](agent/api.md)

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

<a id="ask-focused-questions"></a>

## Tools and results

| Tool | Check |
| --- | --- |
| `fjell_doctor` | Completed checks and recommended actions |
| `fjell_identity` | Typed keys that could collide after conversion to strings |
| `fjell_transfer_plan` | Counts of proposed creates and conflicts |
| `fjell_contracts` | Differences between API results and contract expectations |
| `fjell_graph_explain` | Read budget for a graph selection |
| `fjell_package_check` | Conflicts in a supplied npm lockfile |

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
