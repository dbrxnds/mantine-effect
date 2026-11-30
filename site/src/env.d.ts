/// <reference types="vite/client" />
/// <reference types="@effect/ui/html/MarkdownContent" />

declare module "virtual:docs-pages" {
  /** A page's frontmatter (`DocsFrontmatter` in `content.ts`) and its path. */
  export interface PageEntry {
    /** The page's path under `site/content`, without `.md`: `core/badge`. Also its URL. */
    readonly path: string
    readonly title: string
    readonly description: string
    readonly group: string
    readonly props?: string
    readonly styles?: string
    readonly upstream?: string
    readonly source?: string
    readonly package?: string
    readonly order?: string
  }
  export const pages: ReadonlyArray<PageEntry>
}

declare module "prismjs/components/*"
