// Minimal parser for the top-level keys of a SKILL.md frontmatter that the
// scripts in this repository read. skills-ref does the full YAML validation.
// Returns null when the file has no frontmatter.
export function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return null;
  const fields = {};
  let current = null;
  let block = false; // inside a folded (>), literal (|) or nested value
  for (const line of match[1].split(/\r?\n/)) {
    const key = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (key) {
      current = key[1];
      const value = key[2].trim();
      block = ["", ">", ">-", "|", "|-"].includes(value);
      fields[current] = block ? "" : unquote(value);
    } else if (current && block && /^\s+\S/.test(line)) {
      fields[current] = `${fields[current]} ${line.trim()}`.trim();
    }
  }
  return { fields, body: text.slice(match[0].length) };
}

// Plain, 'single-quoted' and "double-quoted" YAML scalars on one line.
function unquote(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  return value;
}
