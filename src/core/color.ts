/**
 * Color functions, ported from @mantine/core (`MantineProvider/color-functions`).
 * Same inputs, same output strings.
 */
import type { MantineGradient, MantineTheme } from "./theme.ts"
import { rem } from "./units.ts"
import { isVirtualColor, type VirtualColor } from "./virtualColor.ts"

export interface RGBA {
  readonly r: number
  readonly g: number
  readonly b: number
  readonly a: number
}

const isHexColor = (hex: string): boolean => /^#?([0-9A-F]{3}){1,2}([0-9A-F]{2})?$/i.test(hex)

const hexToRgba = (color: string): RGBA => {
  let hexString = color.replace("#", "")
  if (hexString.length === 3) {
    const s = hexString.split("")
    hexString = [s[0], s[0], s[1], s[1], s[2], s[2]].join("")
  }
  if (hexString.length === 8) {
    return {
      r: parseInt(hexString.slice(0, 2), 16),
      g: parseInt(hexString.slice(2, 4), 16),
      b: parseInt(hexString.slice(4, 6), 16),
      a: parseInt(hexString.slice(6, 8), 16) / 255
    }
  }
  const parsed = parseInt(hexString, 16)
  return { r: (parsed >> 16) & 255, g: (parsed >> 8) & 255, b: parsed & 255, a: 1 }
}

const rgbStringToRgba = (color: string): RGBA => {
  const [r = 0, g = 0, b = 0, a] = color.replace(/[^0-9,./]/g, "").split(/[/,]/).map(Number)
  return { r, g, b, a: a === undefined ? 1 : a }
}

const hslStringToRgba = (hslaString: string): RGBA => {
  const matches = hslaString.match(
    /^hsla?\(\s*(\d+)\s*,\s*(\d+%)\s*,\s*(\d+%)\s*(,\s*(0?\.\d+|\d+(\.\d+)?))?\s*\)$/i
  )
  if (!matches) return { r: 0, g: 0, b: 0, a: 1 }
  const h = parseInt(matches[1]!, 10)
  const s = parseInt(matches[2]!, 10) / 100
  const l = parseInt(matches[3]!, 10) / 100
  const a = matches[5] ? parseFloat(matches[5]) : undefined
  const chroma = (1 - Math.abs(2 * l - 1)) * s
  const huePrime = h / 60
  const x = chroma * (1 - Math.abs((huePrime % 2) - 1))
  const m = l - chroma / 2
  const [r, g, b] = huePrime < 1
    ? [chroma, x, 0]
    : huePrime < 2
    ? [x, chroma, 0]
    : huePrime < 3
    ? [0, chroma, x]
    : huePrime < 4
    ? [0, x, chroma]
    : huePrime < 5
    ? [x, 0, chroma]
    : [chroma, 0, x]
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
    a: a || 1
  }
}

/** Parses a hex, `rgb()`/`rgba()` or `hsl()`/`hsla()` color. Anything else is opaque black. */
export const toRgba = (color: string): RGBA => {
  if (isHexColor(color)) return hexToRgba(color)
  if (color.startsWith("rgb")) return rgbStringToRgba(color)
  if (color.startsWith("hsl")) return hslStringToRgba(color)
  return { r: 0, g: 0, b: 0, a: 1 }
}

/** Mantine's `rgba` / `alpha`: the color at the given opacity. CSS variables go through `color-mix`. */
export const rgba = (color: string, alpha: number): string => {
  if (typeof color !== "string" || alpha > 1 || alpha < 0) return "rgba(0, 0, 0, 1)"
  if (color.startsWith("var(")) return `color-mix(in srgb, ${color}, transparent ${(1 - alpha) * 100}%)`
  if (color.startsWith("oklch")) {
    return color.includes("/") ? color.replace(/\/\s*[\d.]+\s*\)/, `/ ${alpha})`) : color.replace(")", ` / ${alpha})`)
  }
  const { r, g, b } = toRgba(color)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export const alpha = rgba

export const darken = (color: string, alpha: number): string => {
  if (color.startsWith("var(")) return `color-mix(in srgb, ${color}, black ${alpha * 100}%)`
  const { r, g, b, a } = toRgba(color)
  const f = 1 - alpha
  const dark = (input: number) => Math.round(input * f)
  return `rgba(${dark(r)}, ${dark(g)}, ${dark(b)}, ${a})`
}

export const lighten = (color: string, alpha: number): string => {
  if (color.startsWith("var(")) return `color-mix(in srgb, ${color}, white ${alpha * 100}%)`
  const { r, g, b, a } = toRgba(color)
  const light = (input: number) => Math.round(input + (255 - input) * alpha)
  return `rgba(${light(r)}, ${light(g)}, ${light(b)}, ${a})`
}

const gammaCorrect = (c: number) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4

export const luminance = (color: string): number => {
  if (color.startsWith("oklch(")) {
    const match = color.match(/oklch\((.*?)%\s/)
    return (match ? parseFloat(match[1]!) : 0) / 100
  }
  const { r, g, b } = toRgba(color)
  return 0.2126 * gammaCorrect(r / 255) + 0.7152 * gammaCorrect(g / 255) + 0.0722 * gammaCorrect(b / 255)
}

export const isLightColor = (color: string, luminanceThreshold = 0.179): boolean =>
  color.startsWith("var(") ? false : luminance(color) > luminanceThreshold

export type MantineColorScheme = "light" | "dark"

export const getPrimaryShade = (theme: MantineTheme, colorScheme: MantineColorScheme): number =>
  typeof theme.primaryShade === "number"
    ? theme.primaryShade
    : colorScheme === "dark"
    ? theme.primaryShade.dark
    : theme.primaryShade.light

export interface ParsedThemeColor {
  readonly color: string
  readonly value: string
  readonly shade: number | undefined
  readonly isThemeColor: boolean
  readonly isLight: boolean
  readonly variable: string | undefined
}

/** Mantine's `parseThemeColor`: `"blue"`, `"blue.3"`, `"dimmed"`, `"#fff"`… */
export const parseThemeColor = ({ color, theme, colorScheme }: {
  readonly color: string
  readonly theme: MantineTheme
  readonly colorScheme?: MantineColorScheme | undefined
}): ParsedThemeColor => {
  if (typeof color !== "string") {
    throw new Error(
      `[mantine-effect] Failed to parse color. Expected color to be a string, instead got ${typeof color}`
    )
  }
  if (color === "bright") {
    const value = colorScheme === "dark" ? theme.white : theme.black
    return {
      color,
      value,
      shade: undefined,
      isThemeColor: false,
      isLight: isLightColor(value, theme.luminanceThreshold),
      variable: "--mantine-color-bright"
    }
  }
  if (color === "dimmed") {
    return {
      color,
      value: colorScheme === "dark" ? theme.colors.dark![2]! : theme.colors.gray![7]!,
      shade: undefined,
      isThemeColor: false,
      isLight: isLightColor(
        colorScheme === "dark" ? theme.colors.dark![2]! : theme.colors.gray![6]!,
        theme.luminanceThreshold
      ),
      variable: "--mantine-color-dimmed"
    }
  }
  if (color === "white" || color === "black") {
    const value = color === "white" ? theme.white : theme.black
    return {
      color,
      value,
      shade: undefined,
      isThemeColor: false,
      isLight: isLightColor(value, theme.luminanceThreshold),
      variable: `--mantine-color-${color}`
    }
  }
  const [_color = "", shade] = color.split(".")
  const colorShade = shade ? Number(shade) : undefined
  const isThemeColor = _color in theme.colors
  if (isThemeColor) {
    const tuple = theme.colors[_color]!
    const colorValue = colorShade !== undefined
      ? tuple[colorShade]!
      : tuple[getPrimaryShade(theme, colorScheme || "light")]!
    return {
      color: _color,
      value: colorValue,
      shade: colorShade,
      isThemeColor,
      isLight: isLightColor(colorValue, theme.luminanceThreshold),
      variable: shade ? `--mantine-color-${_color}-${colorShade}` : `--mantine-color-${_color}-filled`
    }
  }
  return {
    color,
    value: color,
    isThemeColor,
    isLight: isLightColor(color, theme.luminanceThreshold),
    shade: colorShade,
    variable: undefined
  }
}

/** A theme color as its CSS variable, or the color itself when it isn't one. */
export const getThemeColor = (color: string | undefined, theme: MantineTheme): string => {
  const parsed = parseThemeColor({ color: color || theme.primaryColor, theme })
  return parsed.variable ? `var(${parsed.variable})` : (color as string)
}

export const getGradient = (gradient: Partial<MantineGradient> | undefined, theme: MantineTheme): string => {
  const merged = {
    from: gradient?.from || theme.defaultGradient.from,
    to: gradient?.to || theme.defaultGradient.to,
    deg: gradient?.deg ?? theme.defaultGradient.deg ?? 0
  }
  return `linear-gradient(${merged.deg}deg, ${getThemeColor(merged.from, theme)} 0%, ${
    getThemeColor(merged.to, theme)
  } 100%)`
}

export const getAutoContrastValue = (autoContrast: boolean | undefined, theme: MantineTheme): boolean =>
  typeof autoContrast === "boolean" ? autoContrast : theme.autoContrast

export const getContrastColor = ({ color, theme, autoContrast, colorScheme }: {
  readonly color: string | undefined
  readonly theme: MantineTheme
  readonly autoContrast?: boolean | null | undefined
  readonly colorScheme?: MantineColorScheme | undefined
}): string => {
  const _autoContrast = typeof autoContrast === "boolean" ? autoContrast : theme.autoContrast
  if (!_autoContrast) return "var(--mantine-color-white)"
  const parsed = parseThemeColor({ color: color || theme.primaryColor, theme, colorScheme })
  return parsed.isLight ? "var(--mantine-color-black)" : "var(--mantine-color-white)"
}

/** The text color on a virtual color's filled shade, per scheme (`--mantine-color-<name>-contrast`). */
export const getVirtualColorContrast = (
  value: VirtualColor,
  theme: MantineTheme,
  colorScheme: MantineColorScheme
): string =>
  getContrastColor({
    color: colorScheme === "dark" ? value.dark : value.light,
    theme,
    colorScheme,
    autoContrast: true
  })

export const getPrimaryContrastColor = (theme: MantineTheme, colorScheme: MantineColorScheme): string => {
  const primaryColor = theme.colors[theme.primaryColor]!
  if (isVirtualColor(primaryColor)) {
    if (!theme.autoContrast) return "var(--mantine-color-white)"
    return getVirtualColorContrast(primaryColor, theme, colorScheme)
  }
  return getContrastColor({
    color: primaryColor[getPrimaryShade(theme, colorScheme)],
    theme,
    autoContrast: null
  })
}

export type MantineVariant =
  | "filled"
  | "light"
  | "outline"
  | "subtle"
  | "transparent"
  | "white"
  | "gradient"
  | "default"
  | "none"
  | (string & {})

export interface VariantColorsResolverInput {
  readonly color: string
  readonly theme: MantineTheme
  readonly variant: string
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
}

export interface VariantColorResolverResult {
  readonly background?: string | undefined
  readonly hover?: string | undefined
  readonly color?: string | undefined
  readonly border?: string | undefined
  readonly hoverColor?: string | undefined
}

export type VariantColorsResolver = (input: VariantColorsResolverInput) => VariantColorResolverResult

/** Mantine's `defaultVariantColorsResolver`, the colors each variant paints with. */
export const defaultVariantColorsResolver: VariantColorsResolver = ({
  color,
  theme,
  variant,
  gradient,
  autoContrast
}) => {
  const parsed = parseThemeColor({ color, theme })
  const _autoContrast = typeof autoContrast === "boolean" ? autoContrast : theme.autoContrast
  const transparentBorder = `${rem(1)} solid transparent`
  const shadeValue = () => theme.colors[parsed.color]![parsed.shade!]!

  if (variant === "none") {
    return { background: "transparent", hover: "transparent", color: "inherit", border: "none" }
  }
  if (variant === "filled") {
    const isVirtual = parsed.isThemeColor && parsed.shade === undefined && isVirtualColor(theme.colors[parsed.color])
    const textColor = _autoContrast
      ? isVirtual
        ? `var(--mantine-color-${parsed.color}-contrast)`
        : parsed.isLight
        ? "var(--mantine-color-black)"
        : "var(--mantine-color-white)"
      : "var(--mantine-color-white)"
    if (parsed.isThemeColor) {
      if (parsed.shade === undefined) {
        return {
          background: `var(--mantine-color-${color}-filled)`,
          hover: `var(--mantine-color-${color}-filled-hover)`,
          color: textColor,
          border: transparentBorder
        }
      }
      return {
        background: `var(--mantine-color-${parsed.color}-${parsed.shade})`,
        hover: `var(--mantine-color-${parsed.color}-${parsed.shade === 9 ? 8 : parsed.shade + 1})`,
        color: textColor,
        border: transparentBorder
      }
    }
    return { background: color, hover: darken(color, 0.1), color: textColor, border: transparentBorder }
  }
  if (variant === "light") {
    if (parsed.isThemeColor) {
      if (parsed.shade === undefined) {
        return {
          background: `var(--mantine-color-${color}-light)`,
          hover: `var(--mantine-color-${color}-light-hover)`,
          color: `var(--mantine-color-${color}-light-color)`,
          border: transparentBorder
        }
      }
      // Mantine 9: a shade of a theme color is a solid tint, with the color's light text.
      return {
        background: shadeValue(),
        hover: darken(shadeValue(), 0.1),
        color: `var(--mantine-color-${parsed.color}-light-color)`,
        border: transparentBorder
      }
    }
    return { background: rgba(color, 0.1), hover: rgba(color, 0.12), color, border: transparentBorder }
  }
  if (variant === "outline") {
    if (parsed.isThemeColor) {
      if (parsed.shade === undefined) {
        return {
          background: "transparent",
          hover: `var(--mantine-color-${color}-outline-hover)`,
          color: `var(--mantine-color-${color}-outline)`,
          border: `${rem(1)} solid var(--mantine-color-${color}-outline)`
        }
      }
      return {
        background: "transparent",
        hover: rgba(shadeValue(), 0.05),
        color: `var(--mantine-color-${parsed.color}-${parsed.shade})`,
        border: `${rem(1)} solid var(--mantine-color-${parsed.color}-${parsed.shade})`
      }
    }
    return { background: "transparent", hover: rgba(color, 0.05), color, border: `${rem(1)} solid ${color}` }
  }
  if (variant === "subtle") {
    if (parsed.isThemeColor) {
      if (parsed.shade === undefined) {
        return {
          background: "transparent",
          hover: `var(--mantine-color-${color}-light-hover)`,
          color: `var(--mantine-color-${color}-light-color)`,
          border: transparentBorder
        }
      }
      return {
        background: "transparent",
        hover: rgba(shadeValue(), 0.12),
        color: `var(--mantine-color-${parsed.color}-${Math.min(parsed.shade, 6)})`,
        border: transparentBorder
      }
    }
    return { background: "transparent", hover: rgba(color, 0.12), color, border: transparentBorder }
  }
  if (variant === "transparent") {
    if (parsed.isThemeColor) {
      if (parsed.shade === undefined) {
        return {
          background: "transparent",
          hover: "transparent",
          color: `var(--mantine-color-${color}-light-color)`,
          border: transparentBorder
        }
      }
      return {
        background: "transparent",
        hover: "transparent",
        color: `var(--mantine-color-${parsed.color}-${Math.min(parsed.shade, 6)})`,
        border: transparentBorder
      }
    }
    return { background: "transparent", hover: "transparent", color, border: transparentBorder }
  }
  if (variant === "white") {
    if (parsed.isThemeColor) {
      if (parsed.shade === undefined) {
        return {
          background: "var(--mantine-color-white)",
          hover: darken(theme.white, 0.01),
          color: `var(--mantine-color-${color}-filled)`,
          border: transparentBorder
        }
      }
      return {
        background: "var(--mantine-color-white)",
        hover: darken(theme.white, 0.01),
        color: `var(--mantine-color-${parsed.color}-${parsed.shade})`,
        border: transparentBorder
      }
    }
    return { background: "var(--mantine-color-white)", hover: darken(theme.white, 0.01), color, border: transparentBorder }
  }
  if (variant === "gradient") {
    return {
      background: getGradient(gradient, theme),
      hover: getGradient(gradient, theme),
      color: "var(--mantine-color-white)",
      border: "none"
    }
  }
  if (variant === "default") {
    return {
      background: "var(--mantine-color-default)",
      hover: "var(--mantine-color-default-hover)",
      color: "var(--mantine-color-default-color)",
      border: `${rem(1)} solid var(--mantine-color-default-border)`
    }
  }
  return {}
}
