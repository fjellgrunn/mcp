# Using @fjell/mcp 0.1.0 with an agent

An agent inspecting a local diagnosis may need a count and a rule description while the source file must stay inside the user's workspace.

**Read first.** Open [FJELL_AGENT.json](FJELL_AGENT.json) beside this file. Check `distribution` against the application before selecting `service`, `MAX_FRAME`. Use a checked source revision and its lockfile. A version label alone does not establish registry availability.

Use the server's stdio conversation to list tools and exercise the argument schema before returning a result. Keep the startup input fixed and standard output reserved for protocol messages.

**Skip it when appropriate.** If the user can paste a small redacted finding, the CLI alone can be sufficient.

**First test.** Supply an unknown tool name or a path argument outside its schema. Check the protocol error and verify that no file selection changed.

Choose the [API references](agent/api.md), [integration guide](agent/use.md), [verification steps](agent/verify.md) or [task instructions](agent/SKILL.md). Use the source instructions only in a matching checkout. This guidance grants no access or permission to change a service.

---

## Working in the source repository

The following project notes apply to the source checkout. Some commands and links refer to tests or tools omitted from installed packages. Check the cited revision before comparing results.

# Working on mcp

Read-only Model Context Protocol tools for a configured Fjell workspace. This is a source release. Read the [README](README.md) and
[playbook](docs/playbooks.md). Use only local synthetic data for checks.
A projection is insufficient for a replacement. Preserve typed IDs, including
zero, immediate-parent-first containment and independent references. Never
silently fill in missing fields or treat an unsupported guarantee as available.

## Before opening a change

1. Add a failing example and describe the expected observable behavior.
2. For wire changes, update the [specification](https://github.com/fjellgrunn/specification)
   and the [shared conformance suite](https://github.com/fjellgrunn/conformance).
   Apply equivalent tests to each implementation. Keep prior fixtures versioned.
3. Run the commands below from a clean checkout. Record failures, skips and
   environment differences. Never publish as a side effect of testing.

```sh
npm ci && npm test && npm run example && npm pack --dry-run
```
