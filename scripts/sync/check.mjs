// Is there a Mantine release to port? Compares the pinned @mantine/core with npm's
// stable releases and picks the next one: releases are ported one at a time, in
// order, so each Mantine version gets its own port, PR and release here.
//
//   node scripts/sync/check.mjs      → { current, next, latest, pending }
//
// In GitHub Actions it also writes `current`, `next` and `behind` to $GITHUB_OUTPUT.
import * as fs from "node:fs"

const pkg = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8"))
const current = pkg.dependencies["@mantine/core"]

const parse = (version) => version.split(".").map(Number)
const compare = (a, b) => {
  const [x, y] = [parse(a), parse(b)]
  for (let index = 0; index < 3; index++) if (x[index] !== y[index]) return x[index] - y[index]
  return 0
}
const stable = (version) => /^\d+\.\d+\.\d+$/.test(version)

const response = await fetch("https://registry.npmjs.org/@mantine/core", {
  headers: { accept: "application/vnd.npm.install-v1+json" }
})
if (!response.ok) throw new Error(`npm registry: ${response.status}`)
const registry = await response.json()
const latest = registry["dist-tags"].latest
const pending = Object.keys(registry.versions)
  .filter((version) => stable(version) && compare(version, current) > 0 && compare(version, latest) <= 0)
  .sort(compare)

const result = { current, next: pending[0] ?? null, latest, pending }
console.log(JSON.stringify(result, null, 2))

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `current=${current}\nnext=${result.next ?? ""}\nlatest=${latest}\nbehind=${pending.length > 0}\n`
  )
}
