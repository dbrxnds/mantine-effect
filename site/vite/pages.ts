/**
 * `virtual:docs-pages`: the path and frontmatter of every page under
 * `site/content`, for the sidebar, search and the router. Reading them here
 * keeps each page's document in its own chunk: an eager glob of the `.md`
 * modules would put every page in the entry chunk.
 */
import { MarkdownParser } from "@effect/ui/html"
import { Option } from "effect"
import * as fs from "node:fs"
import * as path from "node:path"
import { DocsFrontmatter, DocsIslands } from "../src/content.ts"

const ID = "virtual:docs-pages"
const RESOLVED = "\0" + ID

const walk = (dir: string): Array<string> =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    // `_shared` holds the snippets pages place with islands, not pages.
    if (entry.name.startsWith("_")) return []
    return entry.isDirectory() ? walk(file) : entry.name.endsWith(".md") ? [file] : []
  })

export const readPages = (contentDir: string) =>
  walk(contentDir).sort().map((file) => {
    const { frontmatter } = MarkdownParser.parseMarkdownWithFrontmatter(fs.readFileSync(file, "utf8"), {
      islands: DocsIslands,
      frontmatter: DocsFrontmatter
    })
    const fields = Option.getOrUndefined(frontmatter)
    if (fields === undefined) throw new Error(`${file}: frontmatter is missing`)
    return { path: path.relative(contentDir, file).replace(/\.md$/, "").split(path.sep).join("/"), ...fields }
  })

export const docsPages = (contentDir: string) => ({
  name: "docs-pages",
  resolveId: (id: string) => (id === ID ? RESOLVED : undefined),
  load: (id: string) =>
    id === RESOLVED ? `export const pages = ${JSON.stringify(readPages(contentDir))}\n` : undefined,
  configureServer: (server: {
    watcher: { on: (event: string, listener: (file: string) => void) => void }
    moduleGraph: { getModuleById: (id: string) => unknown; invalidateModule: (module: never) => void }
    ws: { send: (payload: { type: "full-reload" }) => void }
  }) => {
    const refresh = (file: string) => {
      if (!file.startsWith(contentDir) || !file.endsWith(".md")) return
      const module = server.moduleGraph.getModuleById(RESOLVED)
      if (module !== undefined) server.moduleGraph.invalidateModule(module as never)
      server.ws.send({ type: "full-reload" })
    }
    server.watcher.on("add", refresh)
    server.watcher.on("unlink", refresh)
    server.watcher.on("change", refresh)
  }
})

/**
 * A static host has no SPA fallback, so after the build every page gets a copy
 * of index.html at its path. `core/badge.html` is served at `/core/badge` with a
 * 200 by GitHub Pages and Cloudflare Pages alike, with no redirect to a trailing
 * slash. `404.html` catches the rest; the app shows its not-found page there.
 */
export const staticRoutes = (contentDir: string, outDir: string) => ({
  name: "docs-static-routes",
  apply: "build" as const,
  closeBundle: () => {
    const index = path.join(outDir, "index.html")
    if (!fs.existsSync(index)) return
    for (const page of readPages(contentDir)) {
      fs.mkdirSync(path.dirname(path.join(outDir, page.path)), { recursive: true })
      fs.copyFileSync(index, path.join(outDir, `${page.path}.html`))
    }
    fs.copyFileSync(index, path.join(outDir, "404.html"))
  }
})
