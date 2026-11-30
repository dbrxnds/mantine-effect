// Moves the pins to a Mantine release: @mantine/core, @mantine/hooks and
// @mantine/notifications to exactly <version>, and this package's own version to
// the same number, so a mantine-effect release matches the Mantine one it ports.
// Records the release in mantine-sync.json. Then run `pnpm install`, `pnpm gen`
// and `pnpm gen:docs` (the sync workflow does).
//
//   node scripts/sync/bump.mjs 9.8.4
import * as fs from "node:fs"

const version = process.argv[2]
if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) {
  console.error("usage: node scripts/sync/bump.mjs <version>")
  process.exit(1)
}

const pkgUrl = new URL("../../package.json", import.meta.url)
const pkg = JSON.parse(fs.readFileSync(pkgUrl, "utf8"))
const previous = pkg.dependencies["@mantine/core"]
for (const name of ["@mantine/core", "@mantine/hooks", "@mantine/notifications"]) pkg.dependencies[name] = version
pkg.version = version
fs.writeFileSync(pkgUrl, JSON.stringify(pkg, null, 2) + "\n")

const stateUrl = new URL("../../mantine-sync.json", import.meta.url)
const state = fs.existsSync(stateUrl) ? JSON.parse(fs.readFileSync(stateUrl, "utf8")) : { history: [] }
fs.writeFileSync(
  stateUrl,
  JSON.stringify(
    {
      ...state,
      version,
      previous,
      startedAt: new Date().toISOString(),
      history: [...(state.history ?? []), { version, from: previous, startedAt: new Date().toISOString() }]
    },
    null,
    2
  ) + "\n"
)
console.log(`bump: @mantine/* ${previous} → ${version}, mantine-effect ${version}`)
