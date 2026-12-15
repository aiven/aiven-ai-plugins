#!/usr/bin/env node
// Validates the plugin manifests and skills in this repository.
// Run with `npm run validate` from the tools/ folder. CI runs it on every pull request.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parseFrontmatter } from "./lib/frontmatter.mjs";

// The repository root, two levels up from tools/scripts/.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const toolsDir = path.join(root, "tools");
const errors = [];
const fail = (file, message) => errors.push(`${file}: ${message}`);

const PLUGIN_NAME = "aiven";
const MCP_URL = "https://mcp.aiven.live/mcp";

// Every manifest that carries the plugin version. release-please updates
// all of them together (see release-please-config.json).
const VERSIONED_FILES = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
  ".antigravity-plugin/plugin.json",
];

// Plugin manifests that must use the same plugin name.
const PLUGIN_MANIFESTS = VERSIONED_FILES;

// Fields ChatGPT and Codex need to list the plugin.
const OPENAI_INTERFACE_FIELDS = [
  "displayName",
  "shortDescription",
  "longDescription",
  "developerName",
  "category",
  "capabilities",
  "websiteURL",
  "supportURL",
  "privacyPolicyURL",
  "termsOfServiceURL",
  "defaultPrompt",
  "logo",
];

// Files that declare the Aiven MCP server. Each host spells the URL field
// and transport differently.
const MCP_FILES = [
  { file: ".mcp.json", urlField: "url", type: "http" }, // Claude Code, Cursor
  { file: "mcp.json", urlField: "url", type: "streamable-http" }, // Agent Plugins, ChatGPT, Codex
  { file: "mcp_config.json", urlField: "serverUrl" }, // Antigravity
];

// Published JSON Schemas to check manifests against.
const SCHEMAS = [
  { file: "plugin.json", url: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json" },
  { file: "mcp.json", url: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json" },
  { file: ".claude-plugin/plugin.json", url: "https://www.schemastore.org/claude-code-plugin-manifest.json" },
  { file: ".claude-plugin/marketplace.json", url: "https://www.schemastore.org/claude-code-marketplace.json" },
  { file: ".antigravity-plugin/plugin.json", url: "https://antigravity.google/schemas/v1/plugin.json" },
];

// Antigravity reads only the first 24,000 bytes of a SKILL.md body.
const MAX_SKILL_BODY_BYTES = 24_000;
const SKILL_NAME_PATTERN = /^aiven(-[a-z0-9]+)+$/;
const MAX_DESCRIPTION_LENGTH = 1024;

function readJson(file) {
  const full = path.join(root, file);
  if (!existsSync(full)) {
    fail(file, "file is missing");
    return null;
  }
  try {
    return JSON.parse(readFileSync(full, "utf8"));
  } catch (error) {
    fail(file, `invalid JSON: ${error.message}`);
    return null;
  }
}

function checkPathExists(file, field, value) {
  if (typeof value !== "string" || /^https?:\/\//.test(value)) return;
  const target = path.join(root, path.dirname(file), value);
  // Paths in nested manifests are resolved from the repo root by most hosts,
  // so accept either location.
  if (!existsSync(target) && !existsSync(path.join(root, value))) {
    fail(file, `${field} points to "${value}", which does not exist`);
  }
}

function checkManifests() {
  // Claude Code installs the packages in a lockfile at the plugin root when
  // someone installs the plugin, and the Claude plugin directory holds such a
  // version for review. The dev tooling lives in tools/ instead.
  for (const file of ["package.json", "package-lock.json", "npm-shrinkwrap.json", "bun.lock", "bun.lockb"]) {
    if (existsSync(path.join(root, file))) fail(file, "move it into tools/: a package file at the repository root is installed with the plugin");
  }

  // The root plugin.json holds the version; the other manifests must match it.
  const version = readJson("plugin.json")?.version;

  for (const file of VERSIONED_FILES) {
    const json = readJson(file);
    if (!json) continue;
    if (json.version !== version) {
      fail(file, `version is ${json.version}, expected ${version} (from plugin.json)`);
    }
  }

  for (const file of PLUGIN_MANIFESTS) {
    const json = readJson(file);
    if (!json) continue;
    if (json.name !== PLUGIN_NAME) fail(file, `name is "${json.name}", expected "${PLUGIN_NAME}"`);
    for (const field of ["logo", "skills", "mcpServers"]) checkPathExists(file, field, json[field]);
  }

  for (const file of [".claude-plugin/marketplace.json", ".cursor-plugin/marketplace.json"]) {
    const json = readJson(file);
    if (!json) continue;
    const plugin = json.plugins?.find((entry) => entry.name === PLUGIN_NAME);
    if (!plugin) fail(file, `no plugin named "${PLUGIN_NAME}"`);
    else checkPathExists(file, "plugins[].source", plugin.source);
  }

  // ChatGPT and Codex read their settings from extensions.com.openai in the
  // root plugin.json. A .codex-plugin/plugin.json would be ignored.
  if (existsSync(path.join(root, ".codex-plugin", "plugin.json"))) {
    fail(".codex-plugin/plugin.json", "remove it: ChatGPT and Codex settings live in plugin.json under extensions.com.openai");
  }
  const openai = readJson("plugin.json")?.extensions?.["com.openai"];
  if (!openai?.interface) {
    fail("plugin.json", "extensions.com.openai.interface is missing");
  } else {
    for (const field of OPENAI_INTERFACE_FIELDS) {
      if (openai.interface[field] === undefined) fail("plugin.json", `extensions.com.openai.interface.${field} is missing`);
    }
    // The OpenAI dashboard refuses a longer name or subtitle at submission.
    for (const field of ["displayName", "shortDescription"]) {
      if (openai.interface[field]?.length > 30) {
        fail("plugin.json", `extensions.com.openai.interface.${field} must be 30 characters or fewer`);
      }
    }
    for (const field of ["logo", "composerIcon"]) {
      const value = openai.interface[field];
      if (typeof value === "string" && !value.startsWith("./")) {
        fail("plugin.json", `extensions.com.openai.interface.${field} must start with "./"`);
      }
      checkPathExists("plugin.json", `extensions.com.openai.interface.${field}`, value);
    }
  }

  const codexMarketplace = readJson(".agents/plugins/marketplace.json");
  if (codexMarketplace && !codexMarketplace.plugins?.some((entry) => entry.name === PLUGIN_NAME)) {
    fail(".agents/plugins/marketplace.json", `no plugin named "${PLUGIN_NAME}"`);
  }

  for (const { file, urlField, type } of MCP_FILES) {
    const json = readJson(file);
    if (!json) continue;
    const server = json.mcpServers?.[PLUGIN_NAME];
    if (!server) {
      fail(file, `no MCP server named "${PLUGIN_NAME}"`);
      continue;
    }
    if (server[urlField] !== MCP_URL) {
      fail(file, `mcpServers.${PLUGIN_NAME}.${urlField} is ${server[urlField]}, expected ${MCP_URL}`);
    }
    if (type && server.type !== type) {
      fail(file, `mcpServers.${PLUGIN_NAME}.type is ${server.type}, expected "${type}"`);
    }
  }
}

async function checkSchemas() {
  const ajv07 = new Ajv({ strict: false, allErrors: true });
  const ajv2020 = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv07);
  addFormats(ajv2020);

  for (const { file, url } of SCHEMAS) {
    const json = readJson(file);
    if (!json) continue;
    let schema;
    try {
      const response = await fetch(url, { redirect: "follow" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      schema = await response.json();
    } catch (error) {
      fail(file, `could not fetch schema ${url}: ${error.message}`);
      continue;
    }
    const ajv = String(schema.$schema).includes("2020-12") ? ajv2020 : ajv07;
    const { $schema, ...data } = json;
    const validate = ajv.compile(schema);
    if (!validate(schema.properties?.$schema ? json : data)) {
      for (const error of validate.errors) {
        fail(file, `schema ${url}: ${error.instancePath || "/"} ${error.message}`);
      }
    }
  }
}

function readFrontmatter(file, text) {
  const parsed = parseFrontmatter(text);
  if (!parsed) {
    fail(file, "missing YAML frontmatter");
    return { fields: {}, body: text };
  }
  return parsed;
}

function checkMarkdownLinks(file) {
  const text = readFileSync(path.join(root, file), "utf8").replace(/```[\s\S]*?```/g, "");
  for (const [, target] of text.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const resolved = path.join(root, path.dirname(file), decodeURI(target.split("#")[0]));
    if (!existsSync(resolved)) fail(file, `link to "${target}" does not resolve`);
  }
}

function listMarkdown(dir) {
  return readdirSync(path.join(root, dir), { recursive: true })
    .map((entry) => path.join(dir, entry))
    .filter((entry) => entry.endsWith(".md") && statSync(path.join(root, entry)).isFile());
}

function checkSkills() {
  const skillsDir = path.join(root, "skills");
  const skills = readdirSync(skillsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  if (skills.length === 0) fail("skills/", "no skills found");

  for (const { name } of skills) {
    const dir = path.join("skills", name);
    const file = path.join(dir, "SKILL.md");
    if (!existsSync(path.join(root, file))) {
      fail(dir, "missing SKILL.md");
      continue;
    }

    const { fields, body } = readFrontmatter(file, readFileSync(path.join(root, file), "utf8"));
    if (fields.name !== name) fail(file, `name is "${fields.name}", expected the folder name "${name}"`);
    if (!SKILL_NAME_PATTERN.test(name)) fail(file, `skill names start with "aiven-" and use lowercase letters, digits and hyphens`);
    if (!fields.description) fail(file, "description is missing");
    else if (fields.description.length > MAX_DESCRIPTION_LENGTH) {
      fail(file, `description is ${fields.description.length} characters, over ${MAX_DESCRIPTION_LENGTH}`);
    }
    if ("allowed-tools" in fields && !/^[A-Za-z][\w-]*(\([^)]*\))?( [A-Za-z][\w-]*(\([^)]*\))?)*$/.test(fields["allowed-tools"])) {
      fail(file, `allowed-tools must be a space-separated list such as "Bash(curl:*) Read"`);
    }
    const bytes = Buffer.byteLength(body, "utf8");
    if (bytes > MAX_SKILL_BODY_BYTES) {
      fail(file, `body is ${bytes} bytes, over ${MAX_SKILL_BODY_BYTES}. Move detail into references/`);
    }

    for (const markdown of listMarkdown(dir)) checkMarkdownLinks(markdown);

    const result = spawnSync(path.join(toolsDir, "node_modules", ".bin", "skills-ref"), ["validate", dir], {
      cwd: root,
      encoding: "utf8",
    });
    if (result.status !== 0) fail(dir, `skills-ref: ${(result.stderr || result.stdout).trim()}`);
  }
}

checkManifests();
await checkSchemas();
checkSkills();
checkMarkdownLinks("README.md");

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):\n`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log("All manifests and skills are valid.");
