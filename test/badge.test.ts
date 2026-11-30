import { Badge as MBadge, ThemeIcon as MThemeIcon } from "@mantine/core"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import type { ReactElement } from "react"
import { Badge } from "../src/components/Badge.ts"
import { ThemeIcon } from "../src/components/ThemeIcon.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/**
 * Parity, minus the attributes Mantine leaks onto the DOM: ThemeIcon passes
 * `color`, `radius` and `gradient` through `...others` to its `<div>`. The
 * port doesn't copy that quirk.
 */
const expectParityDropping = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  leaked: ReadonlyArray<string>
) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
      nodes.map((node) =>
        typeof node === "string" ? node : {
          ...node,
          attrs: Object.fromEntries(Object.entries(node.attrs).filter(([key]) => !leaked.includes(key))),
          children: strip(node.children)
        }
      )
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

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
    ["unstyled", { unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Badge(h, props as any).children("Label"), m(MBadge, props, "Label")))
  }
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
    ["style props", { m: "xs", w: 50, className: "extra" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParityDropping((h) => ThemeIcon(h, props as any).children("i"), m(MThemeIcon, props, "i"), [
        "color",
        "radius",
        "gradient"
      ]))
  }
})
