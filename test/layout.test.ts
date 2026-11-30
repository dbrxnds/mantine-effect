import {
  AspectRatio as MAspectRatio,
  Box as MBox,
  Card as MCard,
  CardSection as MCardSection,
  Center as MCenter,
  Container as MContainer,
  Divider as MDivider,
  Flex as MFlex,
  Grid as MGrid,
  GridCol as MGridCol,
  Group as MGroup,
  Paper as MPaper,
  SimpleGrid as MSimpleGrid,
  Space as MSpace,
  Stack as MStack
} from "@mantine/core"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import type { ReactElement } from "react"
import { AspectRatio } from "../src/components/AspectRatio.ts"
import { Box } from "../src/components/Box.ts"
import { Card, CardSection } from "../src/components/Card.ts"
import { Center } from "../src/components/Center.ts"
import { Container } from "../src/components/Container.ts"
import { Divider } from "../src/components/Divider.ts"
import { Flex } from "../src/components/Flex.ts"
import { Grid, GridCol } from "../src/components/Grid.ts"
import { Group } from "../src/components/Group.ts"
import { Paper } from "../src/components/Paper.ts"
import { SimpleGrid } from "../src/components/SimpleGrid.ts"
import { Space } from "../src/components/Space.ts"
import { Stack } from "../src/components/Stack.ts"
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

describe("Box parity", () => {
  it.effect("default", () => expectParity((h) => Box(h).children("x"), m(MBox, {}, "x")))
  it.effect("component, variant, size, mod, style props", () => {
    const props = {
      component: "section",
      variant: "a",
      size: "lg",
      mod: ["x", { y: 1 }],
      mt: "md",
      c: "red",
      hiddenFrom: "sm",
      lightHidden: true,
      className: "c",
      style: { color: "blue" }
    } as const
    return expectParity((h) => Box(h, props).children("x"), m(MBox, props, "x"))
  })
  it.effect("number size", () => expectParity((h) => Box(h, { size: 10 }).children("x"), m(MBox, { size: 10 }, "x")))
})

const simple = (
  name: string,
  port: (h: any, props: any) => any,
  mantine: unknown,
  cases: ReadonlyArray<readonly [string, Record<string, unknown>]>
) =>
  describe(`${name} parity`, () => {
    for (const [title, props] of cases) {
      it.effect(title, () => expectParity((h) => port(h, props).children("a", h.b("b")), m(mantine, props, "a", m("b", null, "b"))))
    }
  })

simple("Stack", Stack, MStack, [
  ["default", {}],
  ["gap align justify", { gap: 12, align: "center", justify: "space-between", variant: "v" }],
  ["styles api + style props", { className: "c", classNames: { root: "r" }, styles: { root: { color: "red" } }, p: "xl", unstyled: true }]
])

simple("Group", Group, MGroup, [
  ["default", {}],
  ["options", { gap: "xs", align: "flex-start", justify: "center", wrap: "nowrap", variant: "v", mt: 4 }],
  ["grow without preventGrowOverflow", { grow: true, preventGrowOverflow: false }]
])

describe("Group grow parity", () => {
  it.effect("grow divides by child count", () =>
    expectParity(
      (h) => Group(h, { grow: true, gap: "lg" }).children(h.span("a"), h.span("b"), h.span("c")),
      m(MGroup, { grow: true, gap: "lg" }, m("span", null, "a"), m("span", null, "b"), m("span", null, "c"))
    ))
  it.effect("grow ignores falsy children", () =>
    expectParity(
      (h) => Group(h, { grow: true }).children(h.span("a"), false, null, h.span("b")),
      m(MGroup, { grow: true }, m("span", null, "a"), false, null, m("span", null, "b"))
    ))
})

simple("Flex", Flex, MFlex, [
  ["default", {}],
  ["flex props", { gap: "md", rowGap: 4, columnGap: "xl", align: "center", justify: "flex-end", wrap: "wrap", direction: "column" }],
  ["component + style props", { component: "section", m: "sm", style: { color: "red" }, variant: "v" }]
])

simple("Center", Center, MCenter, [
  ["default", {}],
  ["inline", { inline: true, mod: "x" }],
  ["component", { component: "span", c: "blue" }]
])

simple("Container", Container, MContainer, [
  ["default", {}],
  ["size key", { size: "xs" }],
  ["size number", { size: 420 }],
  ["fluid", { fluid: true, size: "lg" }],
  ["grid strategy", { strategy: "grid", px: 0 }]
])

simple("AspectRatio", AspectRatio, MAspectRatio, [
  ["default", {}],
  ["ratio", { ratio: 16 / 9, maw: 300 }]
])

simple("Paper", Paper, MPaper, [
  ["default", {}],
  ["shadow radius border", { shadow: "md", radius: "lg", withBorder: true, p: "md" }],
  ["number radius, css shadow", { radius: 0, shadow: "0 0 1px red", variant: "v" }],
  ["component", { component: "section" }]
])

simple("SimpleGrid", SimpleGrid, MSimpleGrid, [
  ["default", {}],
  ["cols spacing", { cols: 3, spacing: "lg" }],
  ["vertical spacing", { cols: 2, spacing: 10, verticalSpacing: "xl", mt: "xs" }],
  ["container type", { type: "container", cols: 4, classNames: { container: "cc" } }]
])

describe("Space parity", () => {
  for (const [title, props] of [
    ["h", { h: "md" }],
    ["w", { w: 20 }],
    ["explicit min", { w: 10, miw: 5, h: "xl", mih: 2 }]
  ] as const) {
    it.effect(title, () => expectParity((h) => Space(h, props), m(MSpace, props)))
  }
})

describe("Divider parity", () => {
  const cases: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    ["default", {}],
    ["color size variant", { color: "red", size: "sm", variant: "dashed" }],
    ["css color, number size", { color: "#abc", size: 3 }],
    ["vertical", { orientation: "vertical" }],
    ["label", { label: "Or", labelPosition: "center" }],
    ["label default position", { label: "Label", my: "md" }]
  ]
  for (const [title, props] of cases) {
    it.effect(title, () => expectParity((h) => Divider(h, props as any), m(MDivider, props)))
  }
  it.effect("label node", () =>
    expectParity(
      (h) => Divider(h, { label: h.b("x"), labelPosition: "left" }),
      m(MDivider, { label: m("b", null, "x"), labelPosition: "left" })
    ))
})

describe("Grid parity", () => {
  it.effect("default", () =>
    expectParity(
      (h) => Grid(h).children(GridCol(h).children("a"), GridCol(h, { span: 6 }).children("b")),
      m(MGrid, null, m(MGridCol, null, "a"), m(MGridCol, { span: 6 }, "b"))
    ))
  it.effect("grid options", () => {
    const grid = { gutter: "xl", justify: "center", align: "stretch", columns: 24, className: "g", classNames: { col: "cn" } } as const
    return expectParity(
      (h) =>
        Grid(h, grid).children(
          GridCol(h, { grid, span: 8, offset: 4, order: 2 }).children("a"),
          GridCol(h, { grid, span: "auto", offset: 0 }).children("b"),
          GridCol(h, { grid, span: "content", className: "x", style: { color: "red" } }).children("c")
        ),
      m(
        MGrid,
        grid,
        m(MGridCol, { span: 8, offset: 4, order: 2 }, "a"),
        m(MGridCol, { span: "auto", offset: 0 }, "b"),
        m(MGridCol, { span: "content", className: "x", style: { color: "red" } }, "c")
      )
    )
  })
  it.effect("grow", () => {
    const grid = { grow: true, gutter: 5 }
    return expectParity(
      (h) => Grid(h, grid).children(GridCol(h, { grid, span: 4 }).children("a")),
      m(MGrid, grid, m(MGridCol, { span: 4 }, "a"))
    )
  })
  it.effect("container type with breakpoints", () => {
    const grid = { type: "container", breakpoints: { xs: "100px", sm: "200px", md: "300px", lg: "400px", xl: "500px" } } as const
    return expectParity(
      (h) => Grid(h, grid).children(GridCol(h, { grid, span: 3 }).children("a")),
      m(MGrid, grid, m(MGridCol, { span: 3 }, "a"))
    )
  })
  // Mantine leaks `overflow` onto the root as a DOM attribute; the port only writes the variable.
  it.effect("overflow", () =>
    expectParity(
      (h) => Grid(h, { overflow: "hidden", mt: "md" }).children("a"),
      m(MGrid, { overflow: "hidden", mt: "md" }, "a"),
      { ignoreMantineAttrs: ["overflow"] }
    ))
})

describe("Card parity", () => {
  it.effect("default", () => expectParity((h) => Card(h).children("x"), m(MCard, null, "x")))
  it.effect("paper props + padding", () => {
    const props = { padding: "xl", shadow: "sm", radius: "md", withBorder: true, mt: 3, className: "c", style: { color: "red" } } as const
    return expectParity((h) => Card(h, props).children("x"), m(MCard, props, "x"))
  })
  it.effect("sections first/last", () =>
    expectParity(
      (h) =>
        Card(h).children(
          CardSection(h).children("top"),
          h.p("body"),
          CardSection(h, { withBorder: true, inheritPadding: true }).children("mid"),
          CardSection(h, { component: "section" }).children("bottom")
        ),
      m(
        MCard,
        null,
        m(MCardSection, null, "top"),
        m("p", null, "body"),
        m(MCardSection, { withBorder: true, inheritPadding: true }, "mid"),
        m(MCardSection, { component: "section" }, "bottom")
      )
    ))
  it.effect("single section is first and last", () =>
    expectParity((h) => Card(h).children(CardSection(h).children("s")), m(MCard, null, m(MCardSection, null, "s"))))
  it.effect("card styles api reaches sections", () => {
    const card = { classNames: { root: "r", section: "s" }, styles: { section: { color: "red" } } } as const
    return expectParity(
      (h) => Card(h, card).children(h.p("x"), CardSection(h, { card, classNames: { section: "own" } }).children("s"), h.p("y")),
      m(MCard, card, m("p", null, "x"), m(MCardSection, { classNames: { section: "own" } }, "s"), m("p", null, "y"))
    )
  })
})
