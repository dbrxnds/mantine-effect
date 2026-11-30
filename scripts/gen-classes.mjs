// Regenerates src/core/classes.ts from @mantine/core's CSS-module maps.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const root = new URL("../node_modules/@mantine/core/esm", import.meta.url).pathname
const out = {}
const walk = (dir) => {
  for (const file of readdirSync(dir)) {
    const path = join(dir, file)
    if (statSync(path).isDirectory()) walk(path)
    else if (file.endsWith(".module.css.mjs")) {
      const match = readFileSync(path, "utf8").match(/var classes = (\{.*\});/)
      out[file.replace(".module.css.mjs", "")] = JSON.parse(match[1])
    }
  }
}
walk(root)
let source = "/**\n * Mantine CSS-module class names, generated from @mantine/core (MIT) by\n * `node scripts/gen-classes.mjs`. They match the vendored `mantine.css`.\n */\n\n"
for (const key of Object.keys(out).sort()) source += `export const ${key}Classes = ${JSON.stringify(out[key])} as const\n`
writeFileSync(new URL("../src/core/classes.ts", import.meta.url), source)
