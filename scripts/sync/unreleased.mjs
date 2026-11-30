// Mantine's commits on master since the pinned release, in the parts the port
// follows. The daily job keeps them in one tracking issue, so changes on the way
// are visible before the release that ships them (the port follows releases,
// because its parity tests compare against the published @mantine/core).
//
//   node scripts/sync/unreleased.mjs   → writes sync/UNRELEASED.md, prints the count
import { execFileSync } from "node:child_process"
import * as fs from "node:fs"

const pkg = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8"))
const pinned = pkg.dependencies["@mantine/core"]

const api = (path) =>
  JSON.parse(execFileSync("gh", ["api", "-H", "Accept: application/vnd.github+json", path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }))

const FOLLOWED = /^(packages\/@mantine\/(core|hooks|notifications)\/src\/|apps\/mantine\.dev\/src\/pages\/(core|x\/notifications|theming|styles)|packages\/@docs\/(demos\/src\/demos\/(core|notifications)|styles-api)\/)/

const compare = api(`repos/mantinedev/mantine/compare/${pinned}...master`)
const followed = (compare.files ?? []).filter((file) => FOLLOWED.test(file.filename))

const lines = [
  `Commits on mantinedev/mantine master since ${pinned}, the release this port follows. They are ported when Mantine releases them.`,
  "",
  `https://github.com/mantinedev/mantine/compare/${pinned}...master`,
  "",
  `## Commits (${compare.commits.length})`,
  "",
  ...compare.commits.map((commit) =>
    `- [\`${commit.sha.slice(0, 7)}\`](${commit.html_url}) ${commit.commit.message.split("\n")[0]}`
  ),
  "",
  `## Files the port follows (${followed.length})`,
  "",
  ...followed.map((file) => `- \`${file.filename}\` ${file.status}`),
  "",
  `_Updated ${new Date().toISOString()} by the Mantine sync workflow._`
]

fs.mkdirSync(new URL("../../sync/", import.meta.url), { recursive: true })
fs.writeFileSync(new URL("../../sync/UNRELEASED.md", import.meta.url), lines.join("\n"))
console.log(compare.commits.length)
