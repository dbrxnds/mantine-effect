import { markdown } from "@effect/ui/html/MarkdownVite"
import { DevToolsVite } from "@effect/ui-devtools/node"
import * as fs from "node:fs"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import { DocsFrontmatter, DocsIslands } from "./src/content.ts"
import { docsPages, staticRoutes } from "./vite/pages.ts"

const at = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const version = (file: string) => JSON.parse(fs.readFileSync(at(file), "utf8")).version as string

export default defineConfig(({ command }) => ({
  root: at("."),
  // GitHub Pages serves the site from /mantine-effect/: `DOCS_BASE=/mantine-effect/ pnpm build:docs`.
  base: process.env.DOCS_BASE ?? "/",
  // Every route serves index.html, which hydrates nothing: the app renders in the browser.
  appType: "spa",
  server: { port: 5299 },
  define: {
    __MANTINE_VERSION__: JSON.stringify(version("../node_modules/@mantine/core/package.json")),
    __PORT_VERSION__: JSON.stringify(version("../package.json"))
  },
  resolve: {
    // Demos import the package by its name, as a reader's app would.
    alias: [
      { find: /^mantine-effect$/, replacement: at("../src/index.ts") },
      { find: /^mantine-effect\/styles\.css$/, replacement: at("../src/styles/styles.css") },
      { find: /^#icons$/, replacement: at("./src/generated/icons.ts") }
    ]
  },
  build: { outDir: at("./dist"), emptyOutDir: true, chunkSizeWarningLimit: 1500 },
  plugins: [
    // Pages are Markdown, compiled while Vite builds: no parser ships to the browser,
    // and a page that uses an island or a field outside the vocabulary fails the build.
    markdown({ islands: DocsIslands, frontmatter: DocsFrontmatter }),
    docsPages(at("./content")),
    staticRoutes(at("./content"), at("./dist")),
    // Effect UI DevTools on the dev server only: the inspector overlay, hot reload
    // and the MCP server at http://127.0.0.1:4774/mcp.
    ...(command === "serve" ? [DevToolsVite.plugin({ dispatch: true, overlay: { position: "BottomRight" } })] : [])
  ]
}))
