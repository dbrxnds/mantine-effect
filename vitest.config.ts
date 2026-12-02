import { markdown } from "@effect/ui/html/MarkdownVite"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"
import { DocsFrontmatter, DocsIslands } from "./site/src/content.ts"
import { docsPages } from "./site/vite/pages.ts"

const at = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  define: { __MANTINE_VERSION__: JSON.stringify("test"), __PORT_VERSION__: JSON.stringify("test") },
  // The docs' pages and shared snippets, as the site's build compiles them, and
  // `virtual:docs-pages`, the pages' frontmatter the navigation reads.
  plugins: [markdown({ islands: DocsIslands, frontmatter: DocsFrontmatter }), docsPages(at("./site/content"))],
  resolve: {
    // The docs' demos import the package by its name, as a reader's app would.
    alias: [
      { find: /^mantine-effect$/, replacement: at("./src/index.ts") },
      { find: /^#icons$/, replacement: at("./site/src/generated/icons.ts") }
    ]
  },
  test: {
    include: ["test/**/*.test.ts"],
    // A behavior-parity scenario plays each step on Mantine and on the port and
    // waits for both to settle: a long one runs for several seconds.
    testTimeout: 30_000
  }
})
