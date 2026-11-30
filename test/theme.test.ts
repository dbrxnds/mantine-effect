import { createTheme as mCreateTheme, MantineProvider as MProvider, virtualColor as mVirtualColor } from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { themeCss } from "../src/core/cssVariables.ts"
import { DEFAULT_THEME, mergeMantineTheme, virtualColor } from "../src/core/theme.ts"

const brand = ["#f0f4ff", "#dbe4ff", "#bac8ff", "#91a7ff", "#748ffc", "#5c7cfa", "#4c6ef5", "#4263eb", "#3b5bdb", "#364fc7"] as const

const mantineStyleTag = (theme: object): string => {
  const html = renderToStaticMarkup(createElement(MProvider, { theme: mCreateTheme(theme as any) }, null))
  const match = html.match(/<style data-mantine-styles="true">([\s\S]*?)<\/style>/)
  return match ? match[1]!.replaceAll("&quot;", "\"").replaceAll("&gt;", ">").replaceAll("&amp;", "&") : ""
}

describe("themeCss", () => {
  it("is empty past the scheme blocks for the default theme, as Mantine's deduplicated output", () => {
    assert.strictEqual(themeCss(DEFAULT_THEME), mantineStyleTag({}))
  })

  it("matches MantineProvider for a custom theme", () => {
    const override = {
      primaryColor: "brand",
      colors: { brand },
      defaultRadius: "md",
      fontFamily: "Inter, sans-serif",
      // Mantine's mergeMantineTheme writes a lone `fontFamily` into the shared
      // DEFAULT_THEME.headings object, which leaks into later renders. Setting
      // headings.fontFamily keeps the reference provider clean.
      headings: { fontFamily: "Inter, sans-serif" },
      primaryShade: { light: 5, dark: 7 },
      autoContrast: true
    } as const
    assert.strictEqual(themeCss(mergeMantineTheme(DEFAULT_THEME, override)), mantineStyleTag(override))
  })

  it("matches MantineProvider for a virtual color", () => {
    const ours = mergeMantineTheme(DEFAULT_THEME, {
      colors: { primary: virtualColor({ name: "primary", light: "teal", dark: "pink" }) }
    })
    const theirs = { colors: { primary: mVirtualColor({ name: "primary", light: "teal", dark: "pink" }) } }
    assert.strictEqual(themeCss(ours), mantineStyleTag(theirs))
  })
})
