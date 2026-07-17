import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const compatibilityPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "references",
  "runtime-compatibility.json"
);

function codedError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

export function readRuntimeCompatibility() {
  return JSON.parse(fs.readFileSync(compatibilityPath, "utf8"));
}

function parseVersion(value) {
  const match = String(value).trim().match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
  if (!match) throw codedError("INVALID_SEMVER", `Invalid semantic version: ${value}`);
  return match.slice(1).map(Number);
}

function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1;
  }
  return 0;
}

export function satisfiesVersionRange(version, range) {
  return String(range).trim().split(/\s+/).every((constraint) => {
    const match = constraint.match(/^(>=|<=|>|<|=)?(.+)$/);
    if (!match) return false;
    const comparison = compareVersions(version, match[2]);
    switch (match[1] || "=") {
      case ">=": return comparison >= 0;
      case "<=": return comparison <= 0;
      case ">": return comparison > 0;
      case "<": return comparison < 0;
      default: return comparison === 0;
    }
  });
}

export function assertCompatibleVersion(code, label, version, range) {
  if (!satisfiesVersionRange(version, range)) {
    throw codedError(code, `${label} ${version} does not satisfy supported range ${range}`, {
      label,
      version,
      supportedRange: range
    });
  }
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
    path.join(root, "node_modules", "@geoverse", "layout-engine", "src", "index.mjs")
  ];
}

function findEngineInRoots(roots, source) {
  const tried = [];
  for (const root of [...new Set(roots.map((value) => path.resolve(value)))]) {
    for (const candidate of engineCandidates(root)) {
      tried.push(candidate);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return { entry: candidate, source, tried };
    }
  }
  return { source, tried };
}

function resolveInstalledPackage() {
  try {
    const requireFromCwd = createRequire(pathToFileURL(path.join(process.cwd(), "__geoverse_resolver__.cjs")));
    const entry = requireFromCwd.resolve("@geoverse/layout-engine");
    return fs.existsSync(entry) ? { entry, source: "installed", tried: [entry] } : undefined;
  } catch {
    return undefined;
  }
}

function notFound(source, tried) {
  throw codedError(
    "GEOVERSE_LAYOUT_ENGINE_NOT_FOUND",
    `Could not resolve @geoverse/layout-engine from ${source}. Install it, pass --engine-root <workspace>, set GEOVERSE_LAYOUT_ROOT, or run inside the GeoVerse layout workspace. Tried: ${tried.slice(0, 12).join(", ")}`,
    { source, tried }
  );
}

export function resolveLayoutEngine({ engineRoot } = {}) {
  if (engineRoot) {
    const resolved = findEngineInRoots([engineRoot], "explicit");
    if (resolved.entry) return resolved;
    return notFound("--engine-root", resolved.tried);
  }

  if (process.env.GEOVERSE_LAYOUT_ROOT) {
    const resolved = findEngineInRoots([process.env.GEOVERSE_LAYOUT_ROOT], "environment");
    if (resolved.entry) return resolved;
    return notFound("GEOVERSE_LAYOUT_ROOT", resolved.tried);
  }

  const installed = resolveInstalledPackage();
  if (installed) return installed;

  const skillDirectory = path.dirname(fileURLToPath(import.meta.url));
  const resolved = findEngineInRoots(
    [...ancestors(process.cwd()), ...ancestors(skillDirectory)],
    "nearest-workspace"
  );
  if (resolved.entry) return resolved;
  return notFound("nearest workspace", resolved.tried);
}

export function resolveLayoutEngineEntry(options = {}) {
  return resolveLayoutEngine(options).entry;
}

function findPackageRoot(entry, expectedName) {
  for (const directory of ancestors(path.dirname(entry))) {
    const packagePath = path.join(directory, "package.json");
    if (!fs.existsSync(packagePath)) continue;
    const manifest = JSON.parse(fs.readFileSync(packagePath, "utf8"));
    if (manifest.name === expectedName) return { root: directory, manifest };
  }
  throw codedError("GEOVERSE_PACKAGE_MANIFEST_NOT_FOUND", `Could not locate ${expectedName}/package.json from ${entry}`);
}

export async function loadLayoutEngine(options = {}) {
  const resolved = resolveLayoutEngine(options);
  const engine = await import(pathToFileURL(resolved.entry).href);
  const compatibility = readRuntimeCompatibility();
  const version = String(engine.ENGINE_VERSION || "");
  assertCompatibleVersion(
    "ENGINE_VERSION_UNSUPPORTED",
    compatibility.engine.package,
    version,
    compatibility.engine.supported
  );
  return { ...resolved, engine, version, compatibility };
}

export function resolveGeoVersePackage(engineEntry, packageName, relativeFile) {
  const fullName = packageName.startsWith("@") ? packageName : `@geoverse/${packageName}`;
  const enginePackage = findPackageRoot(engineEntry, "@geoverse/layout-engine");
  const siblingRoot = path.join(path.dirname(enginePackage.root), fullName.split("/")[1]);
  const candidate = path.join(siblingRoot, relativeFile);
  if (!fs.existsSync(candidate)) {
    throw codedError(
      "GEOVERSE_PACKAGE_FILE_NOT_FOUND",
      `Could not locate ${fullName}/${relativeFile} next to ${enginePackage.root}. Install ${fullName}, build the workspace package, or set --engine-root/GEOVERSE_LAYOUT_ROOT to a complete GeoVerse layout workspace.`,
      { packageName: fullName, candidate }
    );
  }
  const manifestPath = path.join(siblingRoot, "package.json");
  if (!fs.existsSync(manifestPath)) {
    throw codedError("GEOVERSE_PACKAGE_MANIFEST_NOT_FOUND", `Could not locate ${manifestPath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  return {
    entry: candidate,
    root: siblingRoot,
    version: String(manifest.version || ""),
    source: siblingRoot.includes(`${path.sep}node_modules${path.sep}`) ? "installed" : "workspace",
    manifest
  };
}

export function resolveGeoVersePackageFile(engineEntry, packageName, relativeFile) {
  return resolveGeoVersePackage(engineEntry, packageName, relativeFile).entry;
}

export function assertMcpAppCompatibility(version, uiResourceUri) {
  const compatibility = readRuntimeCompatibility();
  assertCompatibleVersion(
    "MCP_APP_VERSION_UNSUPPORTED",
    compatibility.mcpApp.package,
    version,
    compatibility.mcpApp.supported
  );
  if (uiResourceUri !== compatibility.mcpApp.uiResourceUri) {
    throw codedError(
      "WIDGET_URI_UNSUPPORTED",
      `Widget URI ${uiResourceUri} does not match ${compatibility.mcpApp.uiResourceUri}`,
      { actual: uiResourceUri, expected: compatibility.mcpApp.uiResourceUri }
    );
  }
}
