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
import { assert, describe, it } from "@effect/vitest"
import { AspectRatio } from "../src/components/AspectRatio.ts"
import { Box, responsiveVariables } from "../src/components/Box.ts"
import { Card, CardSection } from "../src/components/Card.ts"
import { Center } from "../src/components/Center.ts"
import { Container } from "../src/components/Container.ts"
import { Divider } from "../src/components/Divider.ts"
import { Flex } from "../src/components/Flex.ts"
import { Grid, GridCol, type GridOptions } from "../src/components/Grid.ts"
import { Group } from "../src/components/Group.ts"
import { Paper } from "../src/components/Paper.ts"
import { SimpleGrid, simpleGridVariables } from "../src/components/SimpleGrid.ts"
import { Space } from "../src/components/Space.ts"
import { Stack } from "../src/components/Stack.ts"
import { DEFAULT_THEME } from "../src/core/theme.ts"
import { expectParity, m } from "./parity.ts"

type Cases = ReadonlyArray<readonly [string, Record<string, unknown>]>

describe("Box parity", () => {
  it.effect("default", () => expectParity((h) => Box(h).children("x"), m(MBox, {}, "x")))
  it.effect("component, variant, size, mod, style props", () => {
    const props = {
      component: "section",
      variant: "a",
      size: "lg",
      mod: ["x", { y: 1, dataZ: true, "data-w": "v", off: false }],
      mt: "md",
      c: "red",
      hiddenFrom: "sm",
      visibleFrom: "xs",
      lightHidden: true,
      darkHidden: true,
      className: "c",
      style: { color: "blue" }
    } as const
    return expectParity((h) => Box(h, props).children("x"), m(MBox, props, "x"))
  })
  it.effect("number size", () => expectParity((h) => Box(h, { size: 10 }).children("x"), m(MBox, { size: 10 }, "x")))
  it.effect("responsive style props", () => {
    const props = { mt: { base: "xs", md: "xl" }, p: { sm: 10 }, display: { base: "none", lg: "flex" }, w: { base: 100 } } as const
    return expectParity((h) => Box(h, props).children("x"), m(MBox, props, "x"))
  })
})

const simple = (
  name: string,
  port: (h: any, props: any) => any,
  mantine: unknown,
  cases: Cases,
  mantineQuirks?: ReadonlyArray<string>
) =>
  describe(`${name} parity`, () => {
    for (const [title, props] of cases) {
      it.effect(title, () =>
        expectParity(
          (h) => port(h, props).children("a", h.b("b")),
          m(mantine, props, "a", m("b", null, "b")),
          { mantineQuirks }
        ))
    }
  })

simple("Stack", Stack, MStack, [
  ["default", {}],
  ["gap align justify", { gap: 12, align: "center", justify: "space-between", variant: "v" }],
  ["styles api + style props", { className: "c", classNames: { root: "r" }, styles: { root: { color: "red" } }, p: "xl", unstyled: true }],
  ["vars", { vars: () => ({ root: { "--stack-gap": "3px" } }) }],
  ["responsive style props", { pt: { base: 4, md: "lg" } }]
])

simple("Group", Group, MGroup, [
  ["default", {}],
  ["options", { gap: "xs", align: "flex-start", justify: "center", wrap: "nowrap", variant: "v", mt: 4 }],
  ["grow without preventGrowOverflow", { grow: true, preventGrowOverflow: false }],
  ["grow", { grow: true, gap: 10 }],
  ["grow with style and attributes", { grow: true, style: { color: "red" }, attributes: { root: { "data-a": "1" } } }]
])

describe("Group grow parity", () => {
  it.effect("grow divides by child count", () =>
    expectParity(
      (h) => Group(h, { grow: true, gap: "lg" }).children(h.span("a"), h.span("b"), h.span("c")),
      m(MGroup, { grow: true, gap: "lg" }, m("span", null, "a"), m("span", null, "b"), m("span", null, "c"))
    ))
  it.effect("grow ignores falsy children", () =>
    expectParity(
      (h) => Group(h, { grow: true }).children(h.span("a"), false, null, "", h.span("b")),
      m(MGroup, { grow: true }, m("span", null, "a"), false, null, "", m("span", null, "b"))
    ))
})

simple("Flex", Flex, MFlex, [
  ["default", {}],
  ["flex props", { gap: "md", rowGap: 4, columnGap: "xl", align: "center", justify: "flex-end", wrap: "wrap", direction: "column" }],
  ["component + style props", { component: "section", m: "sm", style: { color: "red" }, variant: "v" }],
  ["responsive direction and gap", { direction: { base: "column", sm: "row" }, gap: { base: "xs", md: 20 } }],
  ["responsive everything", {
    rowGap: { base: 2, xl: "lg" },
    columnGap: { xs: "sm" },
    align: { base: "stretch", lg: "center" },
    justify: { md: "space-between" },
    wrap: { base: "wrap", sm: "nowrap" }
  }],
  ["base-only object is inline", { gap: { base: "lg" }, direction: { base: "row" } }],
  ["mixed plain and responsive", { gap: "md", direction: { base: "column", md: "row" }, mt: { base: 1, sm: 2 } }]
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
  ["size css", { size: "50rem" }],
  ["fluid", { fluid: true, size: "lg" }],
  ["grid strategy", { strategy: "grid", px: 0 }],
  ["responsive style props", { px: { base: "xs", md: "xl" } }]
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
  ["container type", { type: "container", cols: 4, classNames: { container: "cc" } }],
  ["responsive cols and spacing", { cols: { base: 1, sm: 2, lg: 5 }, spacing: { base: 10, sm: "xl" } }],
  ["responsive vertical spacing", { verticalSpacing: { base: "xs", md: "xl" }, spacing: "sm" }],
  ["responsive spacing drives vertical spacing", { spacing: { base: "xs", xl: 30 } }],
  ["cols by breakpoint without base", { cols: { md: 3 } }],
  ["non-theme keys are ignored by media queries", { cols: { base: 1, "40em": 3 } }],
  ["minColWidth", { minColWidth: 200 }],
  ["minColWidth string, auto-fit, ignores cols", { minColWidth: "12rem", autoFlow: "auto-fit", cols: { base: 2, md: 4 } }],
  ["autoRows", { autoRows: "minmax(100px, auto)" }],
  ["container queries", { type: "container", cols: { "300px": 2, "500px": 4 }, spacing: { "500px": "xl" } }],
  ["container queries, vertical spacing", { type: "container", verticalSpacing: { "40em": 30 }, minColWidth: 100 }],
  ["styles api", { classNames: { root: "r" }, styles: { root: { color: "red" } }, className: "c", unstyled: true }]
])

describe("SimpleGrid container base key", () => {
  // Mantine also writes `@container simple-grid (min-width: base)` for a
  // `base` key, a rule browsers drop as invalid; the port writes `base` as
  // the base value only.
  it("base is the base value", () => {
    const variables = simpleGridVariables(DEFAULT_THEME, { type: "container", cols: { base: 1, "300px": 2 } })
    assert.deepStrictEqual(Object.keys(variables), ["base", "300px"])
    assert.strictEqual(variables.base!["--sg-cols"], "1")
  })
})

describe("Space parity", () => {
  for (const [title, props] of [
    ["h", { h: "md" }],
    ["w", { w: 20 }],
    ["explicit min", { w: 10, miw: 5, h: "xl", mih: 2 }],
    ["responsive", { h: { base: "xs", md: "xl" } }]
  ] as const) {
    it.effect(title, () => expectParity((h) => Space(h, props as any), m(MSpace, props)))
  }
})

describe("Divider parity", () => {
  const cases: Cases = [
    ["default", {}],
    ["color size variant", { color: "red", size: "sm", variant: "dashed" }],
    ["css color, number size", { color: "#abc", size: 3 }],
    ["vertical", { orientation: "vertical" }],
    ["label", { label: "Or", labelPosition: "center" }],
    ["label default position", { label: "Label", my: "md" }],
    ["styles api", { label: "L", classNames: { label: "l" }, styles: { label: { color: "red" } } }]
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
  const cols = (grid: GridOptions, specs: ReadonlyArray<Record<string, unknown>>) =>
    expectParity(
      (h) => Grid(h, grid).children(...specs.map((spec, i) => GridCol(h, { grid, ...spec }).children(`c${i}`))),
      m(MGrid, grid, ...specs.map((spec, i) => m(MGridCol, spec, `c${i}`)))
    )
  it.effect("default", () => cols({}, [{}, { span: 6 }]))
  it.effect("grid options", () =>
    cols({ gap: "xl", justify: "center", align: "stretch", columns: 24, className: "g", classNames: { col: "cn" } }, [
      { span: 8, offset: 4, order: 2 },
      { span: "auto", offset: 0 },
      { span: "content", className: "x", style: { color: "red" } },
      { span: 24 }
    ]))
  it.effect("grow", () => cols({ grow: true, gap: 5 }, [{ span: 4 }, { span: "auto" }]))
  it.effect("row and column gaps", () => cols({ rowGap: "xs", columnGap: 30 }, [{ span: 6 }]))
  it.effect("responsive gaps", () =>
    cols({ gap: { base: "xs", md: "xl" }, rowGap: { sm: 4 }, columnGap: { base: 2, lg: "lg" } }, [{ span: 6 }]))
  it.effect("responsive span, offset, order, align", () =>
    cols({}, [
      { span: { base: 12, sm: 6, lg: 3 }, offset: { base: 0, md: 2 }, order: { base: 2, xl: 1 }, align: { base: "center", sm: "flex-end" } },
      { span: { md: "auto" }, align: "flex-start" },
      { span: { base: "content", xl: 4 } }
    ]))
  it.effect("responsive span with grow", () => cols({ grow: true }, [{ span: { base: 12, md: 4 } }]))
  it.effect("grid breakpoints for media queries", () =>
    cols({ breakpoints: { xs: "100px", sm: "200px", md: "300px", lg: "400px", xl: "500px" }, gap: { base: 1, sm: 2 } }, [
      { span: { base: 12, md: 6 } }
    ]))
  it.effect("container type with breakpoints", () =>
    cols({ type: "container", breakpoints: { xs: "100px", sm: "200px", md: "300px", lg: "400px", xl: "500px" } }, [
      { span: 3 }
    ]))
  it.effect("container type with responsive values", () =>
    cols({
      type: "container",
      breakpoints: { xs: "100px", sm: "200px", md: "300px", lg: "400px", xl: "500px" },
      gap: { base: "xs", md: "lg" }
    }, [{ span: { base: 12, sm: 6 }, offset: { lg: 1 }, order: { xs: 3 } }]))
  it.effect("container type without breakpoints (no wrapper)", () =>
    cols({ type: "container", gap: { base: "xs", md: "lg" } }, [{ span: { base: 12, sm: 6 } }]))
  it.effect("col parts", () =>
    cols({ classNames: { root: "r", inner: "i" }, styles: { col: { color: "red" } }, mt: "md", mod: "m" }, [
      { classNames: { col: "own" }, mod: { k: "v" }, p: 4 }
    ]))
  // Mantine leaks `overflow` onto the root as a DOM attribute; the port only writes the variable.
  it.effect("overflow", () =>
    expectParity(
      (h) => Grid(h, { overflow: "hidden", mt: "md" }).children("a"),
      m(MGrid, { overflow: "hidden", mt: "md" }, "a"),
      { mantineQuirks: ["overflow"] }
    ))
})

describe("responsiveVariables", () => {
  it("uses the generated rules for theme breakpoints", () => {
    const out = responsiveVariables({ base: { "--sg-cols": "1" }, md: { "--sg-cols": "3" } }, DEFAULT_THEME)
    assert.strictEqual(out.css, "")
    assert.include(out.className, "mantine-r-md-v-sg-cols")
  })
  it("writes container queries as CSS", () => {
    const out = responsiveVariables({ base: {}, "300px": { "--sg-cols": "2" } }, DEFAULT_THEME, {
      container: (key) => `simple-grid (min-width: ${key})`
    })
    assert.match(out.css, /^@container simple-grid \(min-width: 300px\)\{\.mantine-r-[a-z0-9]+\{--sg-cols:2;\}\}$/)
  })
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
  it.effect("horizontal orientation", () => {
    const card = { orientation: "horizontal" } as const
    return expectParity(
      (h) => Card(h, card).children(CardSection(h, { card }).children("img"), h.div("body")),
      m(MCard, card, m(MCardSection, null, "img"), m("div", null, "body"))
    )
  })
  it.effect("single section is first and last", () =>
    expectParity((h) => Card(h).children(CardSection(h).children("s")), m(MCard, null, m(MCardSection, null, "s"))))
  it.effect("card styles api reaches sections", () => {
    const card = { classNames: { root: "r", section: "s" }, styles: { section: { color: "red" } } } as const
    return expectParity(
      (h) => Card(h, card).children(h.p("x"), CardSection(h, { card, classNames: { section: "own" } }).children("s"), h.p("y")),
      m(MCard, card, m("p", null, "x"), m(MCardSection, { classNames: { section: "own" } }, "s"), m("p", null, "y"))
    )
  })
  it.effect("responsive style props on card and section", () =>
    expectParity(
      (h) => Card(h, { p: { base: "xs", md: "xl" } }).children(CardSection(h, { mb: { sm: 10 } }).children("s")),
      m(MCard, { p: { base: "xs", md: "xl" } }, m(MCardSection, { mb: { sm: 10 } }, "s"))
    ))
})
