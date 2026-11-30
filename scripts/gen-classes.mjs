// Regenerates src/core/classes.ts from @mantine/core's CSS-module maps.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join } from "node:path"

// @mantine/core, plus @mantine/notifications (its `Notifications` map).
const roots = ["@mantine/core", "@mantine/notifications"].map((pkg) =>
  new URL(`../node_modules/${pkg}/esm`, import.meta.url).pathname
)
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
let source = "/**\n * Mantine CSS-module class names, generated from @mantine/core (MIT) by\n * `node scripts/gen-classes.mjs`. They match the vendored `mantine.css`.\n */\n\n"
for (const key of Object.keys(out).sort()) source += `export const ${key}Classes = ${JSON.stringify(out[key])} as const\n`
writeFileSync(new URL("../src/core/classes.ts", import.meta.url), source)
