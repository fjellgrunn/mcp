/** A read-only MCP service over one precomputed Fjell report. */
import { inspect } from "@fjell/doctor";
import { parseJson } from "@fjell/doctor/input";
const revisions = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const descriptions = {
    fjell_doctor: "Return all configured checks, diagnostic counts and remediation guidance.",
    fjell_identity: "Check the domain, typed identities, reference closure and potential cache aliases.",
    fjell_transfer_plan: "Preview transfer counts, conflicts and document round-trip checks without writes.",
    fjell_contracts: "Check business facts and independently supplied API answers.",
    fjell_graph_explain: "Show upper bounds for the configured query. No reader is called.",
    fjell_package_check: "Inspect the configured npm lock for duplicate installations and loose pins.",
};
const sections = {
    fjell_doctor: [
        "domain",
        "identity",
        "snapshot",
        "document",
        "transfer",
        "contracts",
        "graph",
        "packages",
    ],
    fjell_identity: ["domain", "identity", "snapshot"],
    fjell_transfer_plan: ["document", "transfer"],
    fjell_contracts: ["contracts"],
    fjell_graph_explain: ["graph"],
    fjell_package_check: ["packages"],
};
const inventory = Object.entries(descriptions).map(([name, description]) => ({
    name,
    description,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
    },
}));
const obj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const success = (id, result) => ({ jsonrpc: "2.0", id, result });
const failure = (id, code, message) => ({
    jsonrpc: "2.0",
    id,
    error: { code, message },
});
function output(report, name) {
    const selected = sections[name], findings = report.findings.filter((f) => selected.includes(f.category));
    const checks = Object.fromEntries(Object.entries(report.checks).filter(([k]) => selected.includes(k)));
    const required = {
        fjell_transfer_plan: "transfer",
        fjell_contracts: "contracts",
        fjell_graph_explain: "graph",
        fjell_package_check: "packages",
    };
    const section = required[name];
    const available = section === undefined ||
        Object.hasOwn(checks, section) ||
        findings.some((f) => f.category === section);
    const data = {
        format: report.format,
        available,
        ok: available && !findings.some((f) => f.severity === "error"),
        checks,
        findings,
    };
    return {
        content: [{ type: "text", text: JSON.stringify(data) }],
        structuredContent: data,
        isError: false,
    };
}
/** Each process owns one configured input. No URL, path, query or Item is accepted from a tool call. */
export function service(project) {
    const report = inspect(project);
    let state = "new";
    function handle(request) {
        if (!obj(request) ||
            request.jsonrpc !== "2.0" ||
            typeof request.method !== "string")
            return failure(null, -32600, "Invalid request");
        const params = Object.hasOwn(request, "params") ? request.params : {};
        const validParams = obj(params) && (!Object.hasOwn(params, "_meta") || obj(params._meta));
        if (!Object.hasOwn(request, "id")) {
            if (request.method === "notifications/initialized" &&
                state === "initializing" &&
                validParams)
                state = "ready";
            return undefined;
        }
        const id = request.id;
        if (!((typeof id === "string" && id.length <= 256) ||
            (typeof id === "number" && Number.isSafeInteger(id))))
            return failure(null, -32600, "Invalid request");
        if (!validParams)
            return failure(id, -32602, "Invalid params");
        if (request.method === "ping")
            return success(id, {});
        if (request.method === "initialize") {
            if (state !== "new")
                return failure(id, -32600, "Already initialized");
            if (typeof params.protocolVersion !== "string" ||
                !obj(params.capabilities) ||
                !obj(params.clientInfo) ||
                typeof params.clientInfo.name !== "string" ||
                typeof params.clientInfo.version !== "string")
                return failure(id, -32602, "Invalid params");
            state = "initializing";
            return success(id, {
                protocolVersion: revisions.includes(params.protocolVersion)
                    ? params.protocolVersion
                    : revisions[0],
                capabilities: { tools: { listChanged: false } },
                serverInfo: { name: "fjell-mcp", version: "0.1.0" },
                instructions: "Read-only checks of a fixed local snapshot. Check available and ok. No live data or write tools.",
            });
        }
        if (state !== "ready")
            return failure(id, -32002, "Initialize first");
        if (request.method === "tools/list") {
            if (Object.keys(params).some((k) => k !== "_meta"))
                return failure(id, -32602, "Invalid params");
            return success(id, { tools: structuredClone(inventory) });
        }
        if (request.method === "tools/call") {
            if (typeof params.name !== "string" ||
                !Object.hasOwn(descriptions, params.name) ||
                Object.keys(params).some((k) => !["name", "arguments", "_meta"].includes(k)))
                return failure(id, -32602, "Unknown tool or invalid params");
            if (Object.hasOwn(params, "arguments") &&
                (!obj(params.arguments) || Object.keys(params.arguments).length))
                return failure(id, -32602, "Tools accept no arguments");
            return success(id, structuredClone(output(report, params.name)));
        }
        return failure(id, -32601, "Method not found");
    }
    return { handle };
}
export const MAX_FRAME = 65536;
/** Newline-delimited JSON-RPC. Bound input bytes before decoding, then discard the entire oversized frame. */
export async function* serve(project, input) {
    const session = service(project), decoder = new TextDecoder("utf-8", { fatal: true });
    let length = 0, discard = false;
    // Allow one extra byte for a carriage return in CRLF framing.
    const buffer = new Uint8Array(MAX_FRAME + 1);
    function finish() {
        const size = length > 0 && buffer[length - 1] === 13 ? length - 1 : length;
        length = 0;
        if (discard || size > MAX_FRAME) {
            discard = false;
            return JSON.stringify(failure(null, -32600, "Frame too large"));
        }
        if (!size)
            return;
        try {
            const text = decoder.decode(buffer.subarray(0, size));
            if (!text.trim())
                return;
            const answer = session.handle(parseJson(text));
            if (answer !== undefined)
                return JSON.stringify(answer);
            return undefined;
        }
        catch {
            return JSON.stringify(failure(null, -32700, "Parse error"));
        }
    }
    for await (const chunk of input) {
        for (const byte of chunk) {
            if (byte === 10) {
                const s = finish();
                if (s)
                    yield s;
                continue;
            }
            if (length === buffer.length)
                discard = true;
            if (!discard)
                buffer[length++] = byte;
        }
    }
    const s = finish();
    if (s)
        yield s;
}
