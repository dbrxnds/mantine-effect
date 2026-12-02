/**
 * How the docs draw Markdown: every node with the port's own components, as
 * mantine.dev draws MDX with Mantine's. Headings get ids for the table of
 * contents and links to themselves; internal links go through the router.
 */
import type { View } from "@effect/ui"
import { Html, Markdown } from "@effect/ui/html"
import {
  Anchor,
  Blockquote,
  Code,
  List,
  ListItem,
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  Title
} from "mantine-effect"
import { InfoIcon } from "#icons"
import { CodeHighlight } from "./CodeHighlight.ts"

export const inlineText = (nodes: ReadonlyArray<Markdown.Inline>): string =>
  nodes
    .map((node) => {
      switch (node._tag) {
        case "Text":
        case "InlineCode":
          return node.value
        case "HardBreak":
          return " "
        case "Image":
          return node.alt
        default:
          return inlineText(node.content)
      }
    })
    .join("")

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[`'"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/** `{{name}}` in a shared snippet becomes the island's `name` attribute. */
export const substitute = (text: string, values: Readonly<Record<string, string>>) =>
  text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match)

const isExternal = (url: string) => /^[a-z]+:/i.test(url)

/** Where the site is served from: `/`, or `/mantine-effect/` on GitHub Pages. */
const BASE = (import.meta.env?.BASE_URL ?? "/").replace(/\/+$/, "")

/** mantine.dev links (`/core/badge/`, `/styles/styles-api#x`) point at the same path here. */
const normalizeHref = (url: string) => {
  if (isExternal(url) || url.startsWith("#")) return url
  const [path, hash] = url.split("#")
  const trimmed = `${BASE}${(path ?? "").replace(/\/+$/, "")}` || "/"
  return hash === undefined ? trimmed : `${trimmed}#${hash}`
}

/**
 * `keyPrefix` keeps the code blocks' copy buttons apart: a page's blocks and each
 * shared snippet's (which count from 0 again) render under the same parent.
 */
export const docsViews = <Msg>(
  values: Readonly<Record<string, string>> = {},
  keyPrefix = "page"
): Partial<Markdown.Views<Msg>> => ({
  Text: (_h, { value }) => substitute(value, values),
  InlineCode: (h, { value }) => Code(h).children(substitute(value, values)),
  Link: (h, { url }, content) => {
    const href = normalizeHref(substitute(url, values))
    return Anchor(h, {
      href,
      ...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})
    }).children(...content)
  },
  Heading: (h, heading, content) => {
    const text = substitute(inlineText(heading.content), values)
    const id = slugify(text)
    const order = Math.min(heading.level, 6) as 1 | 2 | 3 | 4 | 5 | 6
    return Title(h, { order, className: "docs-heading", attributes: { root: { id, "data-order": String(order) } } })
      // mantine.dev's `MdxTitle`: the heading's text links to the heading.
      .children(h.a.class("docs-heading-anchor mantine-focus-auto").attr("href", `#${id}`).children(...content))
  },
  Paragraph: (h, _paragraph, content) => Text(h, { className: "docs-paragraph" }).children(...content),
  CodeBlock: (h, { language, value }, index) =>
    CodeHighlight(h, {
      code: substitute(value, values),
      language: language._tag === "Some" ? language.value : "ts",
      key: `${keyPrefix}-block-${index}`
    }),
  List: (h, list, items) =>
    List(h, { type: list.isOrdered ? "ordered" : "unordered", className: "docs-list", spacing: 4 }).children(...items),
  ListItem: (h, _item, blocks) => ListItem(h).children(...(blocks as ReadonlyArray<View.Content<Msg>>)),
  // mantine.dev's `MdxInfo`.
  Blockquote: (h, _quote, blocks) =>
    Blockquote(h, { className: "docs-blockquote", radius: "md", icon: InfoIcon(h, { size: 28 }) }).children(...blocks),
  Table: (h, _table, header, rows) =>
    h.div.class("docs-table").children(
      Table(h, docsTable).children(
        TableThead(h, { table: docsTable }).children(header),
        TableTbody(h, { table: docsTable }).children(...rows)
      )
    ),
  TableRow: (h, _row, cells) => TableTr(h, { table: docsTable }).children(...cells),
  TableCell: (h, _cell, content, alignment, isHeader) =>
    (isHeader ? TableTh : TableTd)(h, {
      table: docsTable,
      ...(alignment === "None" ? {} : { ta: alignment.toLowerCase() as "left" | "center" | "right" })
    }).children(...content)
})

const docsTable = { withTableBorder: true, withColumnBorders: true, verticalSpacing: "xs" } as const

export type { Html }
