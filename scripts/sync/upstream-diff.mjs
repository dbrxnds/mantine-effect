// What changed upstream between two Mantine tags, in the parts the port follows:
// the components, hooks and notifications sources, the docs pages, demos and Styles
// API data. Writes sync/UPSTREAM.md: the commits, the changed files by area, and the
// release notes. The porting agent works from it, and the PR quotes it.
//
//   node scripts/sync/upstream-diff.mjs 9.8.3 9.8.4
//
// Needs `gh` (authenticated) for the GitHub API.
import { execFileSync } from "node:child_process"
import * as fs from "node:fs"

const [from, to] = process.argv.slice(2)
if (!from || !to) {
  console.error("usage: node scripts/sync/upstream-diff.mjs <from> <to>")
  process.exit(1)
}

const gh = (...args) => execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
const api = (path) => JSON.parse(gh("api", "-H", "Accept: application/vnd.github+json", path))

const AREAS = [
  ["Components", /^packages\/@mantine\/core\/src\/components\//],
  ["Core (theme, styles, provider)", /^packages\/@mantine\/core\/src\/(core|utils)\//],
  ["Hooks", /^packages\/@mantine\/hooks\/src\//],
  ["Notifications", /^packages\/@mantine\/notifications\/src\//],
  ["Docs pages", /^apps\/mantine\.dev\/src\/pages\/(core|x\/notifications|theming|styles|getting-started)/],
  ["Docs demos", /^packages\/@docs\/demos\/src\/demos\/(core|notifications|theming|styles)\//],
  ["Styles API data", /^packages\/@docs\/styles-api\//],
  ["Changelog", /^(changelog|apps\/mantine\.dev\/src\/pages\/changelog)\//]
]

const compare = api(`repos/mantinedev/mantine/compare/${from}...${to}`)
const files = compare.files ?? []
let release = ""
try {
  release = api(`repos/mantinedev/mantine/releases/tags/${to}`).body ?? ""
} catch {
  release = "(no GitHub release notes)"
}

const lines = [
  `# Mantine ${from} → ${to}`,
  "",
  `https://github.com/mantinedev/mantine/compare/${from}...${to}`,
  "",
  "## Release notes",
  "",
  release.trim(),
  "",
  `## Commits (${compare.commits.length})`,
  "",
  ...compare.commits.map((commit) =>
    `- [\`${commit.sha.slice(0, 7)}\`](${commit.html_url}) ${commit.commit.message.split("\n")[0]}`
  ),
  ""
]

for (const [area, pattern] of AREAS) {
  const changed = files.filter((file) => pattern.test(file.filename))
  if (changed.length === 0) continue
  lines.push(`## ${area} (${changed.length})`, "")
  for (const file of changed) lines.push(`- \`${file.filename}\` ${file.status} +${file.additions} -${file.deletions}`)
  lines.push("")
}

const other = files.filter((file) => !AREAS.some(([, pattern]) => pattern.test(file.filename)))
lines.push(`Other files changed upstream: ${other.length} (not followed by the port).`, "")

fs.mkdirSync(new URL("../../sync/", import.meta.url), { recursive: true })
fs.writeFileSync(new URL("../../sync/UPSTREAM.md", import.meta.url), lines.join("\n"))
console.log(`upstream-diff: ${compare.commits.length} commits, ${files.length} files → sync/UPSTREAM.md`)
