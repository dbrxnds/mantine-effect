import { Button as MButton } from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import { DEFAULT_THEME } from "../src/core/theme.ts"
import { createMantine } from "../src/Mantine.ts"
import { expectParity, m } from "./parity.ts"

const brand = ["#f0f4ff", "#dbe4ff", "#bac8ff", "#91a7ff", "#748ffc", "#5c7cfa", "#4c6ef5", "#4263eb", "#3b5bdb", "#364fc7"] as const
const override = {
  primaryColor: "brand",
  colors: { brand },
  autoContrast: true,
  components: { Button: { defaultProps: { variant: "light", radius: "xl" } } }
}

describe("createMantine", () => {
  const mantine = createMantine(override)

  it("merges the override and generates its CSS", () => {
    assert.strictEqual(mantine.theme.primaryColor, "brand")
    assert.strictEqual(mantine.theme.spacing.md, DEFAULT_THEME.spacing.md)
    assert.include(mantine.css, "--mantine-color-brand-6: #4c6ef5;")
    assert.include(mantine.css, "--mantine-primary-color-filled: var(--mantine-color-brand-filled);")
  })

  it.effect("binds the theme: custom colors, primary color and component defaultProps", () =>
    expectParity(
      (h) => mantine.Button(h, {}).children("Themed"),
      m(MButton, {}, "Themed"),
      { theme: override }
    ))

  it.effect("options still win over the bound theme's defaults", () =>
    expectParity(
      (h) => mantine.Button(h, { color: "brand.2", variant: "filled" }).children("Themed"),
      m(MButton, { color: "brand.2", variant: "filled" }, "Themed"),
      { theme: override }
    ))
})
