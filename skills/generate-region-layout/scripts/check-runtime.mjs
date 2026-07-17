#!/usr/bin/env node

import { pathToFileURL } from "node:url";
import {
  assertCompatibleVersion,
  assertMcpAppCompatibility,
  extractEngineRoot,
  loadLayoutEngine,
  readRuntimeCompatibility,
  resolveGeoVersePackage
} from "./resolve-layout-engine.mjs";

const parsed = extractEngineRoot(process.argv.slice(2));

try {
  if (parsed.args.length) {
    const error = new Error(`Unexpected arguments: ${parsed.args.join(" ")}`);
    error.code = "INVALID_ARGUMENT";
    throw error;
  }

  const compatibility = readRuntimeCompatibility();
  assertCompatibleVersion(
    "NODE_VERSION_UNSUPPORTED",
    "Node.js",
    process.versions.node,
    compatibility.node.supported
  );

  const runtime = await loadLayoutEngine({ engineRoot: parsed.engineRoot });
  const mcpApp = resolveGeoVersePackage(runtime.entry, "layout-mcp-app", "dist/widget.js");
  const widget = await import(pathToFileURL(mcpApp.entry).href);
  assertMcpAppCompatibility(mcpApp.version, widget.REGION_PLAN_UI_URI);

  process.stdout.write(`${JSON.stringify({
    success: true,
    skill: { name: "generate-region-layout", version: compatibility.skill.version },
    node: { version: process.versions.node, supported: compatibility.node.supported },
    engine: {
      package: compatibility.engine.package,
      version: runtime.version,
      supported: compatibility.engine.supported,
      source: runtime.source,
      entry: runtime.entry
    },
    mcpApp: {
      package: compatibility.mcpApp.package,
      version: mcpApp.version,
      supported: compatibility.mcpApp.supported,
      source: mcpApp.source,
      entry: mcpApp.entry
    },
    widget: { resourceUri: widget.REGION_PLAN_UI_URI }
  }, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({
    success: false,
    code: error.code || "RUNTIME_CHECK_FAILED",
    message: error.message,
    ...(error.details ? { details: error.details } : {})
  }, null, 2)}\n`);
  process.exit(1);
}
