import { Badge as MBadge, ThemeIcon as MThemeIcon } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { createElement } from "react"
import { Badge } from "../src/components/Badge.ts"
import { ThemeIcon } from "../src/components/ThemeIcon.ts"
import { expectParity, m } from "./parity.ts"

describe("Badge parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["light red lg radius", { variant: "light", color: "red", size: "lg", radius: "xs" }],
    ["outline", { variant: "outline", color: "grape.3" }],
    ["dot", { variant: "dot", color: "teal" }],
    ["dot default color", { variant: "dot" }],
    ["css color", { color: "#ff00aa" }],
    ["gradient", { variant: "gradient", gradient: { from: "pink", to: "yellow", deg: 90 } }],
    ["circle ignores radius", { circle: true, radius: "xl" }],
    ["full width", { fullWidth: true }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }],
    ["style props", { mt: "md", px: 20, c: "dimmed", className: "extra", style: { opacity: 0.5 } }],
    ["classNames and styles", { classNames: { label: "lbl", root: "rt" }, styles: { label: { color: "red" } } }],
    ["unstyled", { unstyled: true }],
    ["filled, white, transparent, default", { variant: "white", color: "violet" }],
    ["transparent", { variant: "transparent", size: "xl" }],
    ["default variant", { variant: "default", size: "xs" }],
    ["numeric radius", { radius: 0 }],
    ["css size", { size: "2rem" }],
    ["responsive style props", { px: { base: 4, md: 12 }, display: { base: "none", sm: "inline-flex" } }],
    ["attributes and mod", { attributes: { root: { "data-x": "1" }, label: { "data-l": "2" } }, mod: { kind: "new" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Badge(h, props as any).children("Label"), m(MBadge, props, "Label")))
  }
  it.effect("component tag", () =>
    expectParity((h) => Badge(h, { component: "span" }).children("S"), m(MBadge, { component: "span" }, "S")))
  it.effect("component builder", () =>
    expectParity(
      (h) => Badge(h, { component: h.a.attr("href", "/new") }).children("New"),
      m(MBadge, { component: "a", href: "/new" }, "New")
    ))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => Badge(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }).children("R"),
      m(MBadge, { renderRoot: (props: object) => createElement("div", { ...props, "data-wrapped": "true" }) }, "R")
    ))
  it.effect("sections", () =>
    expectParity(
      (h) => Badge(h, { leftSection: "L", rightSection: h.b("R") }).children("Label"),
      m(MBadge, { leftSection: "L", rightSection: m("b", null, "R") }, "Label")
    ))
})

describe("ThemeIcon parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["light lg radius", { variant: "light", color: "teal", size: "lg", radius: "xl" }],
    ["numeric size", { size: 40 }],
    ["gradient", { variant: "gradient", gradient: { from: "indigo", to: "cyan" } }],
    ["outline css color", { variant: "outline", color: "rgb(10, 20, 30)" }],
    ["autoContrast", { color: "lime.3", autoContrast: true }],
    ["style props", { m: "xs", w: 50, className: "extra" }],
    ["light, filled, white, transparent, default", { variant: "white", color: "pink" }],
    ["transparent", { variant: "transparent" }],
    ["default variant", { variant: "default", size: "xs" }],
    ["css size", { size: "3rem", radius: 0 }],
    ["responsive style props", { mt: { base: 2, lg: 20 } }],
    ["Styles API", { classNames: { root: "r" }, styles: { root: { color: "red" } }, attributes: { root: { "data-x": "1" } }, unstyled: true }]
  ]
  // ThemeIcon passes `color`, `radius` and `gradient` through `...others` to
  // its <div> (Mantine's bug: props leaked as DOM attributes).
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => ThemeIcon(h, props as any).children("i"), m(MThemeIcon, props, "i"), { mantineQuirks: [
        "color",
        "radius",
        "gradient"
      ] }))
  }
})
