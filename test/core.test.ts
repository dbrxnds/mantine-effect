// Differential tests: the port's core against @mantine/core's own exports,
// over many inputs. A Mantine upgrade that changes a helper fails here first.
import * as M from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import * as color from "../src/core/color.ts"
import * as css from "../src/core/cssVariables.ts"
import { parseStyleProps, STYLE_PROPS_DATA } from "../src/core/styleProps.ts"
import { colorsTuple, DEFAULT_THEME, mergeMantineTheme, virtualColor } from "../src/core/theme.ts"
import * as units from "../src/core/units.ts"
import { getDefaultZIndex } from "../src/core/zIndex.ts"

const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

const sizes: ReadonlyArray<unknown> = [
  undefined, 0, "0", 1, 16, -5, 3.5, "10px", "2rem", "1em", "50%", "xs", "sm", "md", "lg", "xl", "compact-sm",
  "calc(1px + 2px)", "var(--x)", "10px 20px", "1px,2px", "", "auto", "h1", "rgba(0, 0, 0, .5)", "clamp(1px, 2px, 3px)"
]

const colors: ReadonlyArray<string> = [
  "blue", "red.3", "grape.9", "gray.0", "dark", "dimmed", "bright", "white", "black", "#fff", "#ff00aa", "#f0a",
  "#11223344", "rgb(10, 20, 30)", "rgba(10, 20, 30, 0.5)", "hsl(120, 50%, 50%)", "hsla(10, 80%, 40%, 0.3)",
  "oklch(70% 0.1 200)", "var(--mantine-color-red-6)", "transparent", "yellow.2", "lime"
]

const themes = {
  default: {},
  violet: { primaryColor: "violet", defaultRadius: "xl", autoContrast: true },
  shade: { primaryShade: { light: 4, dark: 9 }, primaryColor: "cyan", luminanceThreshold: 0.5 },
  numeric: { primaryShade: 9, defaultRadius: 10, scale: 1.25, fontSmoothing: false, cursorType: "pointer" },
  brand: {
    primaryColor: "brand",
    colors: {
      brand: ["#f0f4ff", "#dbe4ff", "#bac8ff", "#91a7ff", "#748ffc", "#5c7cfa", "#4c6ef5", "#4263eb", "#3b5bdb", "#364fc7"]
    },
    fontFamily: "Inter, sans-serif",
    headings: { fontFamily: "Inter, sans-serif", sizes: { h1: { fontSize: "3rem", lineHeight: "1.1", fontWeight: "900" } } },
    fontWeights: { regular: "300", medium: "500", bold: "800" }
  }
} as const

const pair = (override: object) => ({
  ours: mergeMantineTheme(DEFAULT_THEME, override as any),
  theirs: M.mergeMantineTheme(M.DEFAULT_THEME, override as any)
})

describe("units", () => {
  it("rem, em, px, isNumberLike and getSize helpers match", () => {
    for (const value of sizes) {
      if (value !== undefined) {
        assert.strictEqual(units.rem(value), M.rem(value as any), `rem(${String(value)})`)
        assert.strictEqual(units.em(value), M.em(value as any), `em(${String(value)})`)
      }
      assert.strictEqual(units.isNumberLike(value), M.isNumberLike(value), `isNumberLike(${String(value)})`)
      assert.strictEqual(units.getSize(value, "x"), M.getSize(value as any, "x"), `getSize(${String(value)})`)
      assert.strictEqual(units.getSpacing(value), M.getSpacing(value as any))
      assert.strictEqual(units.getRadius(value), M.getRadius(value as any))
      assert.strictEqual(units.getFontSize(value), M.getFontSize(value as any))
      assert.strictEqual(units.getLineHeight(value), M.getLineHeight(value as any))
      assert.strictEqual(units.getShadow(value), M.getShadow(value as any))
    }
  })

  it("getDefaultZIndex matches", () => {
    for (const level of ["app", "modal", "popover", "overlay", "max"] as const) {
      assert.strictEqual(getDefaultZIndex(level), M.getDefaultZIndex(level))
    }
  })
})

describe("theme", () => {
  it("DEFAULT_THEME matches (data fields)", () => {
    assert.deepStrictEqual(plain(DEFAULT_THEME), plain(M.DEFAULT_THEME))
  })

  for (const [name, override] of Object.entries(themes)) {
    it(`mergeMantineTheme matches: ${name}`, () => {
      const { ours, theirs } = pair(override)
      assert.deepStrictEqual(plain(ours), plain(theirs))
    })
  }

  it("colorsTuple and virtualColor match", () => {
    assert.deepStrictEqual(plain(colorsTuple("#fff")), plain(M.colorsTuple("#fff")))
    const ours = virtualColor({ name: "primary", light: "teal", dark: "pink" }) as any
    const theirs = M.virtualColor({ name: "primary", light: "teal", dark: "pink" }) as any
    assert.deepStrictEqual([...ours], [...theirs])
    assert.deepStrictEqual([ours.name, ours.light, ours.dark], [theirs.name, theirs.light, theirs.dark])
  })
})

describe("color functions", () => {
  it("toRgba, rgba, darken, lighten, luminance and isLightColor match", () => {
    for (const c of colors) {
      if (c.startsWith("#") || c.startsWith("rgb") || c.startsWith("hsl")) {
        assert.deepStrictEqual(color.toRgba(c), M.toRgba(c), `toRgba(${c})`)
        assert.strictEqual(color.luminance(c), M.luminance(c), `luminance(${c})`)
      }
      for (const a of [0, 0.1, 0.5, 1]) {
        assert.strictEqual(color.rgba(c, a), M.rgba(c, a), `rgba(${c}, ${a})`)
        assert.strictEqual(color.darken(c, a), M.darken(c, a), `darken(${c}, ${a})`)
        assert.strictEqual(color.lighten(c, a), M.lighten(c, a), `lighten(${c}, ${a})`)
      }
      assert.strictEqual(color.isLightColor(c), M.isLightColor(c), `isLightColor(${c})`)
    }
  })

  for (const [name, override] of Object.entries(themes)) {
    it(`theme-dependent color functions match: ${name}`, () => {
      const { ours, theirs } = pair(override)
      for (const scheme of ["light", "dark"] as const) {
        assert.strictEqual(color.getPrimaryShade(ours, scheme), M.getPrimaryShade(theirs, scheme))
        assert.strictEqual(color.getPrimaryContrastColor(ours, scheme), M.getPrimaryContrastColor(theirs, scheme))
      }
      for (const c of colors) {
        for (const scheme of [undefined, "light", "dark"] as const) {
          assert.deepStrictEqual(
            plain(color.parseThemeColor({ color: c, theme: ours, colorScheme: scheme })),
            plain(M.parseThemeColor({ color: c, theme: theirs, colorScheme: scheme } as any)),
            `parseThemeColor(${c}, ${scheme})`
          )
        }
        assert.strictEqual(color.getThemeColor(c, ours), M.getThemeColor(c, theirs), `getThemeColor(${c})`)
        for (const autoContrast of [undefined, true, false]) {
          assert.strictEqual(
            color.getContrastColor({ color: c, theme: ours, autoContrast }),
            M.getContrastColor({ color: c, theme: theirs, autoContrast }),
            `getContrastColor(${c}, ${autoContrast})`
          )
          for (const variant of ["filled", "light", "outline", "subtle", "transparent", "white", "gradient", "default", "none", "unknown"]) {
            assert.deepStrictEqual(
              plain(color.defaultVariantColorsResolver({ color: c, theme: ours, variant, autoContrast })),
              plain(M.defaultVariantColorsResolver({ color: c, theme: theirs, variant, autoContrast } as any)),
              `variant ${variant} ${c} ${autoContrast}`
            )
          }
        }
      }
      for (const gradient of [undefined, { from: "red", to: "blue" }, { from: "#fff", to: "grape.3", deg: 10 }, { deg: 0 }]) {
        assert.strictEqual(color.getGradient(gradient, ours), M.getGradient(gradient as any, theirs))
      }
    })
  }
})

describe("CSS variables", () => {
  const all = { ...themes, virtual: { colors: { primary: virtualColor({ name: "primary", light: "teal", dark: "pink" }) } } }
  for (const [name, override] of Object.entries(all)) {
    it(`defaultCssVariablesResolver and v8CssVariablesResolver match: ${name}`, () => {
      const theirsOverride = name === "virtual"
        ? { colors: { primary: M.virtualColor({ name: "primary", light: "teal", dark: "pink" }) } }
        : override
      const ours = mergeMantineTheme(DEFAULT_THEME, override as any)
      const theirs = M.mergeMantineTheme(M.DEFAULT_THEME, theirsOverride as any)
      assert.deepStrictEqual(css.defaultCssVariablesResolver(ours), M.defaultCssVariablesResolver(theirs) as any)
      assert.deepStrictEqual(css.v8CssVariablesResolver(ours), M.v8CssVariablesResolver(theirs) as any)
      const input = M.defaultCssVariablesResolver(theirs) as any
      for (const selector of [undefined, ":root", ".scope"]) {
        assert.strictEqual(css.convertCssVariables(input, selector), M.convertCssVariables(input, selector))
      }
    })
  }
})

describe("style props", () => {
  it("STYLE_PROPS_DATA matches", () => {
    assert.deepStrictEqual(plain(STYLE_PROPS_DATA), plain(M.STYLE_PROPS_DATA))
  })

  it("parseStyleProps inline output matches for scalar values", () => {
    const { ours, theirs } = pair(themes.violet)
    const values: Record<string, ReadonlyArray<unknown>> = {
      spacing: ["xs", "-md", 10, "2rem", "auto", 0],
      color: ["blue", "red.3", "dimmed", "bright", "#fff", "var(--x)"],
      textColor: ["blue", "red.3", "dimmed", "bright", "#fff", "var(--x)"],
      fontSize: ["sm", "h2", 13, "1.2em"],
      lineHeight: ["md", "h3", 1.4, "2"],
      fontFamily: ["mono", "monospace", "text", "heading", "headings", "serif"],
      radius: ["md", 6, "50%"],
      border: ["1px solid red", "2px dashed blue.4", 1, "1px"],
      size: [10, "2px", "auto"],
      identity: ["bold", 700, "center", "flex"],
      fontWeight: ["regular", "medium", "bold", 500, "900"]
    }
    for (const [prop, data] of Object.entries(M.STYLE_PROPS_DATA) as Array<[string, { type: string }]>) {
      const inputs = values[data.type] ?? values.identity!
      for (const value of inputs) {
        const theirsOut = M.parseStyleProps({ styleProps: { [prop]: value }, theme: theirs, data: M.STYLE_PROPS_DATA })
        assert.deepStrictEqual(
          parseStyleProps({ [prop]: value } as any, ours),
          theirsOut.inlineStyles as any,
          `${prop}=${String(value)}`
        )
      }
    }
  })
})
