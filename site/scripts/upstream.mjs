// The Mantine source at the pinned version: a sparse, shallow clone of mantinedev/mantine
// at the tag matching the installed @mantine/core, in site/.upstream (git-ignored).
// The docs generators read Mantine's Styles API data from it, and the sync job reads
// the docs pages and demos the port follows.
import { execFileSync } from "node:child_process"
import * as fs from "node:fs"
import * as path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

export const pinnedVersion = () =>
  JSON.parse(fs.readFileSync(path.join(root, "node_modules/@mantine/core/package.json"), "utf8")).version

export const SPARSE = [
  "apps/mantine.dev/src/pages/core/**",
  "apps/mantine.dev/src/pages/x/notifications.mdx",
  "apps/mantine.dev/src/pages/theming/**",
  "apps/mantine.dev/src/pages/styles/**",
  "apps/mantine.dev/src/pages/getting-started.mdx",
  "apps/mantine.dev/src/mdx/**",
  "apps/mantine.dev/src/components/MdxProvider/**",
  "packages/@docs/demos/src/demos/core/**",
  "packages/@docs/demos/src/demos/notifications/**",
  "packages/@docs/demos/src/demos/theming/**",
  "packages/@docs/demos/src/demos/styles/**",
  "packages/@docs/styles-api/**",
  "packages/@mantine/core/src/**",
  "packages/@mantine/notifications/src/**",
  "changelog/**"
]

const git = (cwd, ...args) => execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "inherit"] }).toString()

/** The checkout of `version` (the pinned one by default), cloned on first use. */
export const upstream = (version = pinnedVersion()) => {
  const dir = path.join(root, "site/.upstream", version)
  if (!fs.existsSync(path.join(dir, ".git"))) {
    fs.mkdirSync(path.dirname(dir), { recursive: true })
    execFileSync(
      "git",
      ["clone", "--quiet", "--depth", "1", "--branch", version, "--filter=blob:none", "--sparse", "https://github.com/mantinedev/mantine.git", dir],
      { stdio: "inherit" }
    )
    git(dir, "sparse-checkout", "set", "--no-cone", ...SPARSE)
  }
  return dir
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(upstream(process.argv[2]))
}
