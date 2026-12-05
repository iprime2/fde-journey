// Where `web-push` may end up (M6b). It holds no secret itself, but it is Node-only (node:https,
// node:crypto) and only the server sends notices, so:
// - only lib/push.ts imports it, and lib/push.ts, lib/push-db.ts, lib/push-subscription.ts (Node's
//   URL parser) and lib/push-network.ts (the https agent) are marked server-only (a client import
//   fails the build);
// - the proxy's import graph never reaches it (the proxy runs before every page);
// - no client component's import graph reaches it ("use server" action files are where a client
//   bundle stops: it gets a reference to the action, not its code).
// Reads source files only; nothing is built or run.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const WEB = process.cwd();
const SKIP = new Set(["node_modules", ".next", ".data", ".git", "test-results", "playwright-report", "tests", "public", "db"]);
const PUSH_FILES = ["lib/push.ts", "lib/push-db.ts", "lib/push-subscription.ts", "lib/push-network.ts"];

function sourceFiles(rel = ""): string[] {
  const full = path.join(WEB, rel);
  if (statSync(full).isFile()) return /\.(ts|tsx|mts|mjs|js)$/.test(rel) && !rel.endsWith(".d.ts") ? [rel] : [];
  return readdirSync(full).flatMap((name) => (SKIP.has(name) ? [] : sourceFiles(rel ? path.join(rel, name) : name)));
}

/** Module specifiers a file loads at run time (type-only imports left out). */
function specifiers(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(/^\s*(?:import|export)\s+(?!type\s)(?:[^'"]*?\sfrom\s+)?["']([^"']+)["']/gm)) out.push(m[1]);
  for (const m of source.matchAll(/\bimport\(\s*(?:\/\*[^*]*\*\/\s*)?["']([^"']+)["']\s*\)/g)) out.push(m[1]);
  return out;
}

/** A specifier as a file under web/, or the bare package name. */
function resolve(from: string, spec: string): string {
  const base = spec.startsWith("@/") ? spec.slice(2) : spec.startsWith(".") ? path.join(path.dirname(from), spec) : null;
  if (base === null) return spec;
  for (const ext of ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.tsx"]) {
    const candidate = path.normalize(base + ext);
    if (existsSync(path.join(WEB, candidate)) && statSync(path.join(WEB, candidate)).isFile()) return candidate;
  }
  return path.normalize(base);
}

const read = (rel: string) => readFileSync(path.join(WEB, rel), "utf8");
const directive = (source: string) => /^\s*(?:\/\/[^\n]*\n|\s)*["']use (client|server)["']/.exec(source)?.[1] ?? null;

/** Everything reachable from `start`, not going into "use server" files (other than `start`). */
function graph(start: string): Set<string> {
  const seen = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.(ts|tsx|mjs|js)$/.test(file) || !existsSync(path.join(WEB, file))) continue;
    const source = read(file);
    if (file !== start && directive(source) === "server") continue;
    for (const spec of specifiers(source)) queue.push(resolve(file, spec));
  }
  return seen;
}

describe("web-push stays on the server", () => {
  const files = sourceFiles();

  it("is imported by lib/push.ts only", () => {
    expect(files.length).toBeGreaterThan(50);
    const importers = files.filter((f) => specifiers(read(f)).includes("web-push"));
    expect(importers).toEqual(["lib/push.ts"]);
  });

  it("lib/push.ts, lib/push-db.ts, lib/push-subscription.ts and lib/push-network.ts are server-only", () => {
    for (const file of PUSH_FILES) expect(read(file), file).toMatch(/^import "server-only";$/m);
  });

  it("the proxy never reaches it", () => {
    const reach = graph("proxy.ts");
    expect(reach.size).toBeGreaterThan(3);
    expect(reach).toContain("lib/safe-log.ts");
    for (const forbidden of ["web-push", ...PUSH_FILES, "lib/content-db.ts"]) expect(reach.has(forbidden), forbidden).toBe(false);
  });

  it("no client component reaches it", () => {
    const clients = files.filter((f) => directive(read(f)) === "client");
    expect(clients.length).toBeGreaterThan(5);
    for (const client of clients) {
      const reach = graph(client);
      for (const forbidden of ["web-push", ...PUSH_FILES]) expect(reach.has(forbidden), `${client} reaches ${forbidden}`).toBe(false);
    }
  });

  it("the checker would notice a client import (so it isn't passing vacuously)", () => {
    const reach = graph("lib/content-db.ts");
    expect(reach).toContain("lib/push.ts");
    expect(reach).toContain("web-push");
    expect(specifiers(`import type { RequestOptions } from "web-push";\nimport { x } from "@/lib/push";\nconst m = await import("web-push");`)).toEqual(["@/lib/push", "web-push"]);
  });
});
