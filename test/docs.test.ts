// The docs site: every page parses against the docs' vocabulary, every
// `::Demo` names a demo file and every demo file is placed on its page, and
// every demo server-renders in its frame with no failure.
//
//   pnpm vitest run test/docs.test.ts -t "core/badge"   # one page
import { Html, HtmlServer, Markdown, MarkdownParser } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Option, Schema } from "effect"
import * as fs from "node:fs"
import * as path from "node:path"
import { MantineProvider, Notifications } from "../src/index.ts"
import { DocsFrontmatter, DocsIslands } from "../site/src/content.ts"
import { type DemoModule, DemoView } from "../site/src/doc/Demo.ts"
import { makeDocPage } from "../site/src/doc/DocPage.ts"

const site = path.resolve(import.meta.dirname, "../site")
const contentDir = path.join(site, "content")
const demosDir = path.join(site, "demos")

const walk = (dir: string): Array<string> =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    if (entry.name.startsWith("_")) return []
    return entry.isDirectory() ? walk(file) : entry.name.endsWith(".md") ? [file] : []
  })

const islandIds = (blocks: ReadonlyArray<any>): Array<string> =>
  blocks.flatMap((block) => [
    ...(block._tag === "Island" && block.name === "Demo" ? [block.attributes.id as string] : []),
    ...(Array.isArray(block.blocks) ? islandIds(block.blocks) : []),
    ...(Array.isArray(block.items) ? block.items.flatMap((item: any) => islandIds(item.blocks)) : [])
  ])

const pages = walk(contentDir).map((file) => path.relative(contentDir, file).replace(/\.md$/, ""))

const inProvider = (child: (h: Html.H<never>) => any) =>
  Html.component({ name: "PageHost", model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) =>
      MantineProvider(h, {
        props: { defaultColorScheme: "light" },
        view: () => Notifications(h, { children: child(h as never) })
      })
  })

const host = (id: string, module: DemoModule, source: string) =>
  Html.component({ name: "DemoHost", model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) =>
      MantineProvider(h, {
        props: { defaultColorScheme: "light" },
        view: () => Notifications(h, { children: DemoView(h, { id, module, source }) })
      })
  })

describe("docs", () => {
  it("has pages", () => {
    assert.isAbove(pages.length, 0)
  })

  it("shared snippets parse", () => {
    for (const file of fs.readdirSync(path.join(contentDir, "_shared"))) {
      MarkdownParser.parseMarkdownWithFrontmatter(fs.readFileSync(path.join(contentDir, "_shared", file), "utf8"), {
        islands: DocsIslands
      })
    }
  })

  // A path link opens our page of that path, so it must exist: a mantine.dev page
  // the site doesn't port (hooks, form, dates, guides) is linked by its full URL.
  it("links only to pages the site has", () => {
    const sharedDir = path.join(contentDir, "_shared")
    const files = [
      ...pages.map((page) => path.join(contentDir, `${page}.md`)),
      ...fs.readdirSync(sharedDir).map((file) => path.join(sharedDir, file))
    ]
    const broken = files.flatMap((file) =>
      [...fs.readFileSync(file, "utf8").matchAll(/\]\((\/[^)\s#?]*)[^)]*\)/g)]
        .map((match) => match[1]!.replace(/^\/|\/$/g, ""))
        .filter((target) => target !== "" && !pages.includes(target))
        .map((target) => `${path.relative(contentDir, file)} → /${target}`)
    )
    assert.deepStrictEqual(broken, [])
  })

  for (const page of pages) {
    describe(page, () => {
      const source = fs.readFileSync(path.join(contentDir, `${page}.md`), "utf8")
      const pageDemosDir = path.join(demosDir, page)
      const files = fs.existsSync(pageDemosDir)
        ? fs.readdirSync(pageDemosDir).filter((name) => name.endsWith(".ts")).map((name) => name.replace(/\.ts$/, ""))
        : []

      it("parses, and its demos and their files match", () => {
        const { document, frontmatter } = MarkdownParser.parseMarkdownWithFrontmatter(source, {
          islands: DocsIslands,
          frontmatter: DocsFrontmatter
        })
        assert.isTrue(Option.isSome(frontmatter), "frontmatter")
        const ids = islandIds(document.blocks)
        assert.deepStrictEqual(ids.filter((id) => !files.includes(id)), [], "::Demo without a file")
        assert.deepStrictEqual(files.filter((file) => !ids.includes(file)), [], "demo file not placed on the page")
      })

      // The whole page, as the site renders it: catches what only shows up with every
      // demo and shared snippet under one parent, such as two parts with the same key.
      it.effect("renders the whole page", () =>
        Effect.gen(function*() {
          const { document, frontmatter } = MarkdownParser.parseMarkdownWithFrontmatter(source, {
            islands: DocsIslands,
            frontmatter: DocsFrontmatter
          })
          const modules = yield* Effect.promise(() =>
            Promise.all(files.map((id) => import(path.join(pageDemosDir, `${id}.ts`)) as Promise<DemoModule>))
          )
          const Page = makeDocPage({
            entry: { path: page, ...(Option.getOrThrow(frontmatter) as typeof DocsFrontmatter.Type) },
            document: Markdown.encodeDocument(document),
            demos: Object.fromEntries(files.map((id, index) => [id, modules[index]!])),
            sources: Object.fromEntries(files.map((id) => [id, fs.readFileSync(path.join(pageDemosDir, `${id}.ts`), "utf8")]))
          })
          const rendered = yield* HtmlServer.renderToHtml(inProvider((h) => Page(h, { key: page })), {})
          assert.deepStrictEqual(rendered.failures, [])
          assert.notInclude(rendered.html, "docs-demo-missing")
        }))

      for (const id of files) {
        it.effect(`renders ${id}`, () =>
          Effect.gen(function*() {
            const file = path.join(pageDemosDir, `${id}.ts`)
            const module = (yield* Effect.promise(() => import(file))) as DemoModule
            assert.isTrue(
              module.view !== undefined || module.Demo !== undefined || module.configurator !== undefined ||
                module.stylesApi !== undefined,
              "exports view, Demo, configurator or stylesApi"
            )
            const rendered = yield* HtmlServer.renderToHtml(host(id, module, fs.readFileSync(file, "utf8")), {})
            assert.deepStrictEqual(rendered.failures, [])
            assert.notInclude(rendered.html, "docs-demo-missing")
          }))
      }
    })
  }
})
