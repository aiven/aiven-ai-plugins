#!/usr/bin/env node
// Builds dist/chatgpt/aiven-<version>.zip, the package to upload in the OpenAI
// plugin dashboard (https://platform.openai.com/plugins) with "Create draft
// from ZIP". ChatGPT and Codex share that listing.
//
// Usage, from the tools/ folder: npm run build:chatgpt-zip
//
// The ZIP holds plugin.json, mcp.json, skills/ and the images that plugin.json
// refers to. Two things differ from the files in the repository, because the
// dashboard asks for them and the other hosts don't accept them:
//
// - The package name is the one the dashboard gave the listing. An upload to an
//   existing listing must use the same name.
// - The MCP server entry carries its OAuth settings under
//   extensions["com.openai"].auth. The published Agent Plugins 1.0.0 schema
//   doesn't allow that key, so it stays out of the repository's mcp.json.
//
// Needs the zip command, which macOS and the GitHub Actions Ubuntu runner have.

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

// The name of the Aiven listing in the OpenAI dashboard.
const OPENAI_PACKAGE_NAME = "app-6a3004c9cc2481918ff93adfd94559eb";

// From https://api.aiven.io/.well-known/oauth-authorization-server. The
// dashboard wants these in the package even though the server publishes them.
const MCP_AUTH = {
  type: "oauth",
  authorizationUrl: "https://console.aiven.io/oauth2/authorize",
  tokenUrl: "https://api.aiven.io/v1/oauth2/token",
  registrationUrl: "https://api.aiven.io/v1/oauth2/register",
  client: { mode: "dcr" },
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const outDir = path.join(root, "dist", "chatgpt");
const stageDir = path.join(outDir, "package");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(stageDir, { recursive: true });

const readJson = (file) => JSON.parse(readFileSync(path.join(root, file), "utf8"));
const writeJson = (file, value) => writeFileSync(path.join(stageDir, file), `${JSON.stringify(value, null, 2)}\n`);

const plugin = readJson("plugin.json");
const openai = plugin.extensions?.["com.openai"];
if (!openai?.interface) throw new Error("plugin.json: extensions.com.openai.interface is missing");
writeJson("plugin.json", { ...plugin, name: OPENAI_PACKAGE_NAME });

const mcp = readJson("mcp.json");
const servers = Object.entries(mcp.mcpServers ?? {});
if (servers.length !== 1) throw new Error("mcp.json: the dashboard connects exactly one MCP server");
const [serverName, server] = servers[0];
writeJson("mcp.json", {
  ...mcp,
  mcpServers: { [serverName]: { ...server, extensions: { "com.openai": { auth: MCP_AUTH } } } },
});

cpSync(path.join(root, "skills"), path.join(stageDir, "skills"), {
  recursive: true,
  filter: (source) => path.basename(source) !== ".DS_Store",
});

// Only the images the listing uses, not the README screenshots.
const images = ["logo", "logoDark", "composerIcon", "composerIconDark"]
  .map((field) => openai.interface[field])
  .filter((value) => typeof value === "string");
for (const image of new Set(images)) {
  const target = path.join(stageDir, image);
  mkdirSync(path.dirname(target), { recursive: true });
  cpSync(path.join(root, image), target);
}

const zipName = `aiven-${plugin.version}.zip`;
execFileSync("zip", ["-q", "-X", "-r", path.join("..", zipName), "."], { cwd: stageDir });
rmSync(stageDir, { recursive: true });
console.log(`dist/chatgpt/${zipName}: ${plugin.name} ${plugin.version} as ${OPENAI_PACKAGE_NAME}`);
