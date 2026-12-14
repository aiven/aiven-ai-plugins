#!/usr/bin/env node
// Packs each skill into dist/<skill>.tar.gz and writes dist/index.json, an
// Agent Skills discovery index (https://github.com/cloudflare/agent-skills-discovery-rfc)
// whose URLs point at the GitHub release for the given tag.
//
// Usage, from the tools/ folder: npm run build:release -- <tag>, for example v1.1.0
//
// The release workflow runs this and uploads dist/ to the release. aiven.io
// serves the index.json from the latest release at
// /.well-known/agent-skills/index.json.
//
// Needs GNU tar and gzip. The GitHub Actions Ubuntu runner has both; on macOS,
// `brew install gnu-tar` provides GNU tar as gtar, which is used when present.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "./lib/frontmatter.mjs";

const REPOSITORY = "aiven/aiven-ai-plugins";
const SCHEMA = "https://schemas.agentskills.io/discovery/0.2.0/schema.json";
const TAR = (() => {
  try {
    execFileSync("gtar", ["--version"], { stdio: "ignore" });
    return "gtar";
  } catch {
    return "tar";
  }
})();
const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_DESCRIPTION_LENGTH = 1024;

const tag = process.argv[2];
if (!tag || !/^v\d+\.\d+\.\d+/.test(tag)) {
  console.error("Usage: npm run build:release -- <tag>, for example v1.1.0");
  process.exit(1);
}

// The repository root, two levels up from tools/scripts/. dist/ is written there.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const skillsDir = path.join(root, "skills");
const distDir = path.join(root, "dist");
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir);

// Every file in a skill folder, relative to it, sorted, so the archive is the
// same on every run.
function listFiles(dir, prefix = "") {
  return readdirSync(path.join(dir, prefix), { withFileTypes: true })
    .flatMap((entry) => {
      const relative = path.posix.join(prefix, entry.name);
      if (entry.name === ".DS_Store") return [];
      if (entry.isSymbolicLink()) throw new Error(`${relative}: symlinks are not allowed in a skill`);
      return entry.isDirectory() ? listFiles(dir, relative) : [relative];
    })
    .sort();
}

// A reproducible .tar.gz with SKILL.md and the other files at the archive
// root, as the discovery spec requires: fixed order, timestamps, owners and
// permissions, and no name or time in the gzip header.
function packSkill(dir, files) {
  const tarball = execFileSync(
    TAR,
    [
      "--create",
      "--format=gnu",
      "--sort=name",
      "--mtime=1970-01-01 00:00:00Z",
      "--owner=0",
      "--group=0",
      "--numeric-owner",
      "--mode=u=rw,go=r",
      "--directory",
      dir,
      "--",
      ...files,
    ],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  return execFileSync("gzip", ["-9", "-n", "-c"], { input: tarball, maxBuffer: 64 * 1024 * 1024 });
}

const skills = [];
for (const name of readdirSync(skillsDir).sort()) {
  const dir = path.join(skillsDir, name);
  if (!statSync(dir).isDirectory()) continue;

  const parsed = parseFrontmatter(readFileSync(path.join(dir, "SKILL.md"), "utf8"));
  const description = parsed?.fields.description;
  if (parsed?.fields.name !== name || !NAME_PATTERN.test(name)) {
    throw new Error(`skills/${name}/SKILL.md: name must match the folder and the Agent Skills naming rules`);
  }
  if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
    throw new Error(`skills/${name}/SKILL.md: description is missing or over ${MAX_DESCRIPTION_LENGTH} characters`);
  }

  const files = listFiles(dir);
  if (!files.includes("SKILL.md")) throw new Error(`skills/${name}: missing SKILL.md`);

  const archive = packSkill(dir, files);
  const fileName = `${name}.tar.gz`;
  writeFileSync(path.join(distDir, fileName), archive);

  skills.push({
    name,
    type: "archive",
    description,
    url: `https://github.com/${REPOSITORY}/releases/download/${tag}/${fileName}`,
    digest: `sha256:${createHash("sha256").update(archive).digest("hex")}`,
  });
  console.log(`${fileName}: ${files.length} files, ${archive.length} bytes`);
}

writeFileSync(path.join(distDir, "index.json"), `${JSON.stringify({ $schema: SCHEMA, skills }, null, 2)}\n`);
console.log(`index.json: ${skills.length} skills for ${tag}`);
