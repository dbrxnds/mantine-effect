// Copies Mantine's stylesheet into src/styles. The port renders Mantine's DOM,
// class names, data attributes and CSS variables, so Mantine's own CSS styles
// it unchanged. Run after bumping @mantine/core.
import { readFileSync, writeFileSync } from "node:fs"

const root = new URL("../node_modules/@mantine/core/", import.meta.url)
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"))
const css = readFileSync(new URL("styles.css", root), "utf8")
const layer = readFileSync(new URL("styles.layer.css", root), "utf8")
const header = `/* Vendored from @mantine/core@${pkg.version} (MIT, Copyright (c) 2021 Vitaly Rtishchev). Do not edit: run \`pnpm sync-css\`. */\n`
writeFileSync(new URL("../src/styles/mantine.css", import.meta.url), header + css)
writeFileSync(new URL("../src/styles/mantine.layer.css", import.meta.url), header + layer)
const notificationsRoot = new URL("../node_modules/@mantine/notifications/", import.meta.url)
const notificationsPkg = JSON.parse(readFileSync(new URL("package.json", notificationsRoot), "utf8"))
writeFileSync(
  new URL("../src/styles/notifications.css", import.meta.url),
  `/* Vendored from @mantine/notifications@${notificationsPkg.version} (MIT). Do not edit: run \`pnpm sync-css\`. */\n` +
    readFileSync(new URL("styles.css", notificationsRoot), "utf8")
)
writeFileSync(
  new URL("../src/core/mantineVersion.ts", import.meta.url),
  `/** The @mantine/core version whose CSS and DOM this port tracks. */\nexport const MANTINE_VERSION = "${pkg.version}"\n`
)
console.log(`synced @mantine/core@${pkg.version} styles`)

// Re-generate the combined stylesheet over the new Mantine CSS.
await import("./gen-styles.mjs")
