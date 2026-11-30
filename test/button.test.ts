import { Button as MButton, Loader as MLoader } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Button } from "../src/components/Button.ts"
import { Loader } from "../src/components/Loader.ts"
import { expectParity, m } from "./parity.ts"

describe("Loader parity", () => {
  for (const type of ["oval", "bars", "dots"] as const) {
    it.effect(type, () =>
      expectParity((h) => Loader(h, { type, size: "sm", color: "red" }), m(MLoader, { type, size: "sm", color: "red" })))
  }
})

describe("Button parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["light red lg xl", { variant: "light", color: "red", size: "lg", radius: "xl" }],
    ["outline shade", { variant: "outline", color: "grape.3" }],
    ["css color filled", { color: "#ff00aa" }],
    ["gradient", { variant: "gradient", gradient: { from: "pink", to: "yellow", deg: 90 } }],
    ["compact", { size: "compact-sm", variant: "default" }],
    // Mantine also leaks `justify` onto the <button> as a DOM attribute; the port
    // only writes --button-justify, so `justify` is covered by a unit check.
    ["full width", { fullWidth: true }],
    ["style props", { mt: "md", px: 20, c: "dimmed", className: "extra" }],
    ["disabled", { disabled: true }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Button(h, props as any).children("Label"), m(MButton, props, "Label")))
  }

  it.effect("sections", () =>
      expectParity(
      (h) => Button(h, { leftSection: "L", rightSection: h.b("R") }).children("Label"),
      m(MButton, { leftSection: "L", rightSection: m("b", null, "R") }, "Label")
    ))

  it.effect("loading", () =>
      expectParity((h) => Button(h, { loading: true }).children("Label"), m(MButton, { loading: true }, "Label")))

  it.effect("as a link", () =>
      expectParity(
      (h) => Button(h, { href: "/docs" }).children("Docs"),
      m(MButton, { component: "a", href: "/docs" } as any, "Docs")
    ))
})

describe("Button responsive style props parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["mt and px by breakpoint", { mt: { base: "xs", md: "xl" }, px: { sm: 10, lg: "2rem" } }],
    ["base only object is inline", { w: { base: 200 } }],
    ["color and display", { c: { base: "red", sm: "blue.4" }, display: { base: "none", md: "block" } }],
    ["responsive with plain props", { m: "md", fz: { base: "sm", xl: "lg" }, fw: 700 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Button(h, props as any).children("R"), m(MButton, props, "R")))
  }
})
