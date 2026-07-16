import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

function codedError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function extractEngineRoot(rawArgs) {
  const args = [];
  let engineRoot;
  for (let index = 0; index < rawArgs.length; index += 1) {
    if (rawArgs[index] !== "--engine-root") {
      args.push(rawArgs[index]);
      continue;
    }
    const value = rawArgs[index + 1];
    if (!value || value.startsWith("--")) throw codedError("INVALID_ENGINE_ROOT", "--engine-root requires a directory path");
    engineRoot = value;
    index += 1;
  }
  return { args, engineRoot };
}

function ancestors(start) {
  const values = [];
  let current = path.resolve(start);
  while (true) {
    values.push(current);
    const parent = path.dirname(current);
    if (parent === current) return values;
    current = parent;
  }
}

function engineCandidates(root) {
  return [
    path.join(root, "src", "index.mjs"),
    path.join(root, "packages", "layout-engine", "src", "index.mjs"),
    path.join(root, "geoverse-layout-mcp", "packages", "layout-engine", "src", "index.mjs"),
    path.join(root, "node_modules", "@geoverse", "layout-engine", "src", "index.mjs"),
    path.join(root, "wise", "packages", "layout-engine", "src", "index.mjs")
  ];
}

function resolveInstalledPackage() {
  try {
    const requireFromCwd = createRequire(pathToFileURL(path.join(process.cwd(), "package.json")));
    return requireFromCwd.resolve("@geoverse/layout-engine");
  } catch {
    return undefined;
  }
}

export function resolveLayoutEngineEntry({ engineRoot } = {}) {
  const skillDirectory = path.dirname(fileURLToPath(import.meta.url));
  const explicitRoots = [engineRoot, process.env.GEOVERSE_LAYOUT_ROOT].filter(Boolean).map((value) => path.resolve(value));
  const installed = resolveInstalledPackage();
  if (installed && fs.existsSync(installed)) return installed;
  const searchRoots = [...explicitRoots, ...ancestors(process.cwd()), ...ancestors(skillDirectory)];
  const tried = [];
  for (const root of [...new Set(searchRoots)]) {
    for (const candidate of engineCandidates(root)) {
      tried.push(candidate);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
  }
  throw codedError(
    "GEOVERSE_LAYOUT_ENGINE_NOT_FOUND",
    "Could not resolve @geoverse/layout-engine. Install it, pass --engine-root <layout-engine-or-workspace>, set GEOVERSE_LAYOUT_ROOT, or run inside the GeoVerse layout workspace. Tried: " + tried.slice(0, 12).join(", ")
  );
}

export async function loadLayoutEngine(options = {}) {
  const entry = resolveLayoutEngineEntry(options);
  return { entry, engine: await import(pathToFileURL(entry).href) };
}

export function resolveGeoVersePackageFile(engineEntry, packageName, relativeFile) {
  const layoutEngineRoot = path.resolve(path.dirname(engineEntry), "..");
  const packagesRoot = path.resolve(layoutEngineRoot, "..");
  const candidate = path.join(packagesRoot, packageName, relativeFile);
  if (!fs.existsSync(candidate)) {
    throw codedError(
      "GEOVERSE_PACKAGE_FILE_NOT_FOUND",
      `Could not locate ${packageName}/${relativeFile} next to ${layoutEngineRoot}. Build the workspace package first or set --engine-root/GEOVERSE_LAYOUT_ROOT to a complete GeoVerse layout workspace.`
    );
  }
  return candidate;
}
