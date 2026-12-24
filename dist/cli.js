#!/usr/bin/env node
import { once } from "node:events";
import { readJson } from "@fjell/doctor/input";
import { serve } from "./index.js";
async function run() {
    const path = process.argv[2];
    if (!path || process.argv.length !== 3 || path === "--help") {
        console.error("Usage: fjell-mcp project.json");
        return path === "--help" ? 0 : 2;
    }
    try {
        const project = readJson(path);
        for await (const line of serve(project, process.stdin))
            if (!process.stdout.write(line + "\n"))
                await once(process.stdout, "drain");
        return 0;
    }
    catch {
        console.error("Cannot serve the configured Fjell project. Check the bounded local JSON file and transport.");
        return 2;
    }
}
process.exitCode = await run();
