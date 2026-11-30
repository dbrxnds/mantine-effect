// Reads Mantine's CSS-module class maps from the installed packages and
// renders src/core/classes.ts. The maps aren't in the packages' `exports`
// (the only public route, `Button.classes`, loads React), so they're
// generated; test/installed.test.ts fails if the file drifts from the
// installed version.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"

const roots = ["@mantine/core", "@mantine/notifications"].map((pkg) =>
  new URL(`../node_modules/${pkg}/esm`, import.meta.url).pathname
)

export const readClassMaps = () => {
  const out = {}
  const walk = (dir) => {
    for (const file of readdirSync(dir)) {
      const path = join(dir, file)
      if (statSync(path).isDirectory()) walk(path)
      // Mantine 8 shipped `<Name>.module.css.mjs`, Mantine 9 `<Name>.module.mjs`.
      else if (/\.module(\.css)?\.mjs$/.test(file)) {
        const match = readFileSync(path, "utf8").match(/^var \w+ = (\{[\s\S]*?\});$/m)
        if (!match) throw new Error(`no class map in ${path}`)
        const name = file.replace(/\.module(\.css)?\.mjs$/, "")
        if (out[name]) throw new Error(`duplicate class map ${name}`)
        out[name] = JSON.parse(match[1])
      }
    }
  }
  for (const root of roots) walk(root)
  return out
}

export const renderClassesModule = (maps) => {
  let source = "/**\n * Mantine CSS-module class names, generated from @mantine/core and\n * @mantine/notifications (MIT) by `node scripts/gen-classes.mjs`. They match\n * the installed packages' CSS (`@mantine/core/styles.css`).\n */\n\n"
  for (const key of Object.keys(maps).sort()) source += `export const ${key}Classes = ${JSON.stringify(maps[key])} as const\n`
  return source
}

export const installedVersion = (pkg) =>
  JSON.parse(readFileSync(new URL(`../node_modules/${pkg}/package.json`, import.meta.url), "utf8")).version
