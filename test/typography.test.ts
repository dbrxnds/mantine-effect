import {
  Anchor as MAnchor,
  BackgroundImage as MBackgroundImage,
  Blockquote as MBlockquote,
  Code as MCode,
  Image as MImage,
  Kbd as MKbd,
  List as MList,
  ListItem as MListItem,
  Mark as MMark,
  Table as MTable,
  TableCaption as MTableCaption,
  TableTbody as MTableTbody,
  TableTd as MTableTd,
  TableTfoot as MTableTfoot,
  TableTh as MTableTh,
  TableThead as MTableThead,
  TableTr as MTableTr,
  Text as MText,
  Title as MTitle,
  Typography as MTypography,
  VisuallyHidden as MVisuallyHidden
} from "@mantine/core"
import { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import type { ReactElement } from "react"
import { Anchor } from "../src/components/Anchor.ts"
import { BackgroundImage } from "../src/components/BackgroundImage.ts"
import { Blockquote } from "../src/components/Blockquote.ts"
import { Code } from "../src/components/Code.ts"
import { Image } from "../src/components/Image.ts"
import { Kbd } from "../src/components/Kbd.ts"
import { List, ListItem } from "../src/components/List.ts"
import { Mark } from "../src/components/Mark.ts"
import {
  Table,
  TableCaption,
  TableTbody,
  TableTd,
  TableTfoot,
  TableTh,
  TableThead,
  TableTr
} from "../src/components/Table.ts"
import { Text } from "../src/components/Text.ts"
import { Title } from "../src/components/Title.ts"
import { Typography } from "../src/components/Typography.ts"
import { VisuallyHidden } from "../src/components/VisuallyHidden.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

// ---------------------------------------------------------------------------
// Parity with Mantine's generated styles inlined.
//
// Mantine writes some variables (SimpleGrid, Grid, GridCol) into a generated
// `<style>` element for a random `__m__-*` class, and Flex always adds such a
// class. The port writes those variables inline. This folds each `<style>`
// rule into the style map of the element with its class, drops the class, and
// drops `class=""` (Mantine's Box writes it when there's no class) and the
// preload `<link>` React 19 adds for each `<img>`. Media
// queries would mean a responsive value, which the port doesn't take.

type Tree = ReadonlyArray<NormalNode | string>

const inlineGenerated = (tree: Tree, ignore: ReadonlyArray<string>): Tree => {
  const rules = new Map<string, Record<string, string>>()
  const collect = (nodes: Tree) => {
    for (const node of nodes) {
      if (typeof node === "string") continue
      if (node.tag === "style" && node.attrs["data-mantine-styles"] === "inline") {
        const css = node.children.join("")
        if (css.includes("@")) throw new Error(`unexpected responsive styles: ${css}`)
        for (const [, selector, body] of css.matchAll(/\.([^{]+)\{([^}]*)\}/g)) {
          const decls: Record<string, string> = {}
          for (const decl of body!.split(";")) {
            const index = decl.indexOf(":")
            if (index > 0) decls[decl.slice(0, index).trim()] = decl.slice(index + 1).trim()
          }
          rules.set(selector!, decls)
        }
      } else collect(node.children)
    }
  }
  collect(tree)
  const visit = (nodes: Tree): Tree =>
    nodes.flatMap((node): Array<NormalNode | string> => {
      if (typeof node === "string") return [node]
      if (node.tag === "style" && node.attrs["data-mantine-styles"] === "inline") return []
      // React 19's server renderer hoists a preload <link> for every <img>.
      if (node.tag === "link" && node.attrs.rel === "preload") return []
      const attrs: Record<string, unknown> = { ...node.attrs }
      for (const name of ignore) delete attrs[name]
      const classes = (attrs.class as Array<string> | undefined) ?? []
      let style = attrs.style as Record<string, string> | undefined
      for (const name of classes) {
        const rule = rules.get(name)
        if (rule) style = { ...rule, ...style }
      }
      const kept = classes.filter((name) => !name.startsWith("__m__-"))
      if (kept.length > 0) attrs.class = kept
      else delete attrs.class
      if (style && Object.keys(style).length > 0) attrs.style = style
      return [{ tag: node.tag, attrs, children: visit(node.children) }]
    })
  return visit(tree)
}

const expectParity = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  options: {
    /** Attributes Mantine leaks onto the DOM (a quirk the port doesn't copy). */
    readonly ignoreMantineAttrs?: ReadonlyArray<string> | undefined
  } = {}
): Effect.Effect<void> =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(
        inlineGenerated(normalizeEffect(portHtml), []),
        inlineGenerated(normalizeMantine(mantineHtml), options.ignoreMantineAttrs ?? [])
      )
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

type Cases = ReadonlyArray<readonly [string, Record<string, unknown>]>

const simple = (
  name: string,
  port: (h: any, props: any) => any,
  mantine: unknown,
  cases: Cases,
  ignoreMantineAttrs?: ReadonlyArray<string>
) =>
  describe(`${name} parity`, () => {
    for (const [title, props] of cases) {
      it.effect(title, () =>
        expectParity(
          (h) => port(h, props).children("a", h.b("b")),
          m(mantine, props, "a", m("b", null, "b")),
          { ignoreMantineAttrs }
        ))
    }
  })

simple("Title", Title, MTitle, [
  ["default", {}],
  ["order", { order: 3 }],
  ["heading size", { order: 2, size: "h5" }],
  ["theme size", { order: 4, size: "xl" }],
  ["number size", { size: 40 }],
  ["css size", { size: "2.5rem", order: 6 }],
  ["lineClamp textWrap", { lineClamp: 2, textWrap: "balance" }],
  ["style props + variant", { c: "blue.5", ta: "center", variant: "v", className: "t" }]
])

simple("Text", Text, MText, [
  ["default", {}],
  ["size", { size: "sm" }],
  ["number size", { size: 22 }],
  ["span", { span: true }],
  ["component", { component: "div" }],
  ["lineClamp", { lineClamp: 3 }],
  ["truncate", { truncate: true }],
  ["truncate start", { truncate: "start" }],
  ["truncate end", { truncate: "end" }],
  ["inline inherit", { inline: true, inherit: true }],
  ["gradient", { variant: "gradient", gradient: { from: "red", to: "blue.3", deg: 45 } }],
  ["default gradient", { variant: "gradient" }],
  ["style props", { c: "dimmed", fw: 700, fz: "lg", tt: "uppercase", mod: { x: "y" } }],
  ["styles api", { classNames: { root: "r" }, styles: { root: { color: "red" } }, unstyled: true }]
])

// Mantine leaks the deprecated `color` prop as a DOM attribute; the port only writes --text-color.
simple("Text color", Text, MText, [["theme color", { color: "red" }], ["css color", { color: "#123456" }]], ["color"])

simple("Anchor", Anchor, MAnchor, [
  ["default", { href: "/docs" }],
  ["underline", { href: "/", underline: "always", target: "_blank", rel: "noreferrer" }],
  ["underline never + size", { underline: "never", size: "xs", fw: 500 }],
  ["unstyled", { unstyled: true, className: "x" }],
  ["gradient", { variant: "gradient", gradient: { from: "pink", to: "yellow" } }]
])

simple("Code", Code, MCode, [
  ["default", {}],
  ["block", { block: true }],
  ["color", { color: "blue.1", variant: "v", p: 4 }]
])

simple("Kbd", Kbd, MKbd, [
  ["default", {}],
  ["size", { size: "lg" }],
  ["number size", { size: 20 }]
])

simple("Mark", Mark, MMark, [
  ["default", {}],
  ["theme color", { color: "cyan" }],
  ["shade", { color: "red.3" }],
  ["css color", { color: "#ff0" }],
  ["style props", { fw: 700, variant: "v" }]
])

simple("Blockquote", Blockquote, MBlockquote, [
  ["default", {}],
  ["iconSize", { iconSize: 30, mt: "xl" }],
  ["css iconSize", { iconSize: "2rem" }]
])

// Mantine leaks `color` and `radius` onto the <blockquote> as DOM attributes.
simple("Blockquote color radius", Blockquote, MBlockquote, [
  ["theme color", { color: "red" }],
  ["shade", { color: "grape.3", radius: "xl" }],
  ["css color", { color: "#00ff00", radius: 4 }]
], ["color", "radius"])

describe("Blockquote sections parity", () => {
  it.effect("icon and cite", () =>
    expectParity(
      (h) => Blockquote(h, { icon: h.i("i"), cite: "- Someone" }).children("Quote"),
      m(MBlockquote, { icon: m("i", null, "i"), cite: "- Someone" }, "Quote")
    ))
  it.effect("cite only", () =>
    expectParity(
      (h) => Blockquote(h, { cite: h.b("c"), classNames: { cite: "cc" } }).children("Quote", h.b("x")),
      m(MBlockquote, { cite: m("b", null, "c"), classNames: { cite: "cc" } }, "Quote", m("b", null, "x"))
    ))
  it.effect("icon only", () =>
    expectParity(
      (h) => Blockquote(h, { icon: "!", styles: { icon: { color: "red" } } }).children("Quote"),
      m(MBlockquote, { icon: "!", styles: { icon: { color: "red" } } }, "Quote")
    ))
})

simple("VisuallyHidden", VisuallyHidden, MVisuallyHidden, [["default", {}], ["className", { className: "x", mt: 2 }]])
simple("Typography", Typography, MTypography, [["default", {}], ["styles", { classNames: { root: "r" }, p: "md" }]])

describe("List parity", () => {
  const cases: Cases = [
    ["default", {}],
    ["ordered", { type: "ordered" }],
    ["size spacing padding", { size: "lg", spacing: "xs", withPadding: true }],
    ["listStyleType", { listStyleType: "disc", center: true }],
    ["styles api", { classNames: { item: "i", itemLabel: "l", itemWrapper: "w" }, styles: { itemLabel: { color: "red" } } }],
    ["style props", { mt: "md", c: "red", variant: "v", size: 18 }]
  ]
  for (const [title, list] of cases) {
    it.effect(title, () =>
      expectParity(
        (h) => List(h, list as any).children(ListItem(h, { list: list as any }).children("One"), ListItem(h, { list: list as any }).children("Two")),
        m(MList, list, m(MListItem, null, "One"), m(MListItem, null, "Two"))
      ))
  }
  it.effect("list icon", () => {
    return expectParity(
      (h) => {
        const list = { icon: h.i("*"), center: true }
        return List(h, list).children(
          ListItem(h, { list }).children("One"),
          ListItem(h, { list, icon: h.i("!") }).children("Two")
        )
      },
      m(MList, { icon: m("i", null, "*"), center: true }, m(MListItem, null, "One"), m(MListItem, { icon: m("i", null, "!") }, "Two"))
    )
  })
  it.effect("item props", () =>
    expectParity(
      (h) =>
        List(h).children(
          ListItem(h, { icon: "x", className: "c", style: { color: "red" }, classNames: { itemIcon: "ic" }, mod: "m", mt: 3 }).children("One")
        ),
      m(MList, null, m(MListItem, { icon: "x", className: "c", style: { color: "red" }, classNames: { itemIcon: "ic" }, mod: "m", mt: 3 }, "One"))
    ))
})

describe("Image parity", () => {
  const cases: Cases = [
    ["src", { src: "/a.png" }],
    ["src alt radius fit", { src: "/a.png", alt: "A", radius: "md", fit: "contain", h: 200 }],
    ["number radius", { src: "/a.png", radius: 0, w: "auto" }],
    ["fallback", { fallbackSrc: "/f.png", mod: "x" }],
    ["src wins over fallback", { src: "/a.png", fallbackSrc: "/f.png" }],
    ["no src", {}]
  ]
  for (const [title, props] of cases) {
    it.effect(title, () => expectParity((h) => Image(h, props as any), m(MImage, props)))
  }
})

describe("BackgroundImage parity", () => {
  const cases: Cases = [
    ["src", { src: "/a.png" }],
    ["radius + style props", { src: "/a.png", radius: "sm", p: "md", style: { color: "red" } }],
    ["component", { src: "/a.png", component: "section", radius: 6, variant: "v" }]
  ]
  for (const [title, props] of cases) {
    it.effect(title, () =>
      expectParity((h) => BackgroundImage(h, props as any).children("x"), m(MBackgroundImage, props, "x")))
  }
})

describe("Table parity", () => {
  const tableCases: Cases = [
    ["default", {}],
    ["striped hover borders", { striped: true, highlightOnHover: true, withColumnBorders: true, withTableBorder: true }],
    ["even stripes, no row borders", { striped: "even", withRowBorders: false }],
    ["colors", { striped: true, stripedColor: "red.1", highlightOnHover: true, highlightOnHoverColor: "#eee", borderColor: "blue" }],
    ["colors without flags", { stripedColor: "red.1", highlightOnHoverColor: "#eee" }],
    ["spacing layout caption", { horizontalSpacing: "xl", verticalSpacing: "xs", layout: "fixed", captionSide: "top" }],
    ["sticky header", { stickyHeader: true, stickyHeaderOffset: 60 }],
    ["tabular nums + variant + style props", { tabularNums: true, variant: "vertical", mt: "md", className: "t" }],
    ["styles api", { classNames: { table: "tb", tr: "row", td: "cell", th: "head" }, styles: { td: { color: "red" } } }]
  ]
  for (const [title, table] of tableCases) {
    it.effect(title, () => {
      const t = table as any
      return expectParity(
        (h) =>
          Table(h, t).children(
            TableCaption(h, { table: t }).children("Caption"),
            TableThead(h, { table: t }).children(TableTr(h, { table: t }).children(TableTh(h, { table: t }).children("Name"))),
            TableTbody(h, { table: t }).children(
              TableTr(h, { table: t }).children(TableTd(h, { table: t }).children("Carbon")),
              TableTr(h, { table: t }).children(TableTd(h, { table: t }).children("Iron"))
            ),
            TableTfoot(h, { table: t }).children(TableTr(h, { table: t }).children(TableTh(h, { table: t }).children("Foot")))
          ),
        m(
          MTable,
          table,
          m(MTableCaption, null, "Caption"),
          m(MTableThead, null, m(MTableTr, null, m(MTableTh, null, "Name"))),
          m(MTableTbody, null, m(MTableTr, null, m(MTableTd, null, "Carbon")), m(MTableTr, null, m(MTableTd, null, "Iron"))),
          m(MTableTfoot, null, m(MTableTr, null, m(MTableTh, null, "Foot")))
        )
      )
    })
  }
  it.effect("part props", () =>
    expectParity(
      (h) =>
        Table(h).children(
          TableTbody(h).children(
            TableTr(h, { className: "r", mod: "x", classNames: { tr: "own" } }).children(
              TableTd(h, { style: { color: "red" }, p: 4, styles: { td: { fontWeight: "700" } } }).children("a")
            )
          )
        ),
      m(
        MTable,
        null,
        m(
          MTableTbody,
          null,
          m(MTableTr, { className: "r", mod: "x", classNames: { tr: "own" } }, m(MTableTd, { style: { color: "red" }, p: 4, styles: { td: { fontWeight: 700 } } }, "a"))
        )
      )
    ))
  it.effect("data", () => {
    const data = { caption: "Elements", head: ["Element", "Mass"], body: [["Carbon", "12.011"], ["Iron", "55.845"]], foot: ["Element", "Mass"] }
    return expectParity(
      (h) => Table(h, { data, striped: true }),
      m(MTable, { data, striped: true })
    )
  })
  it.effect("data without caption and foot", () => {
    const data = { head: ["A"], body: [["1"]] }
    return expectParity((h) => Table(h, { data }), m(MTable, { data }))
  })
})

describe("Image onError", () => {
  // View.makeHelper is runtime-only (internal in the typings); a builder is all this needs.
  const h = (View as unknown as { makeHelper: (props: {}, vocabulary: unknown) => Html.H<string> }).makeHelper({}, Html)
  it("sends the message on a load error", () => {
    const img = View.build(Image(h, { src: "/a.png", onError: "FailedImage" }), [])
    assert.isDefined(img.handlers["error"])
  })
  it("listens to nothing without onError", () => {
    const img = View.build(Image(h, { src: "/a.png" }), [])
    assert.isUndefined(img.handlers["error"])
  })
})
