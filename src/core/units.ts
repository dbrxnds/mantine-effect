/**
 * Unit converters and size helpers, ported from @mantine/core
 * (`core/utils/units-converters`, `core/utils/get-size`).
 *
 * The output strings are byte-for-byte Mantine's, so the CSS variables a
 * component writes match what the React version writes.
 */

/** A Mantine size: a theme key such as `"md"`, a number of px, or any CSS length. */
export type MantineSize = "xs" | "sm" | "md" | "lg" | "xl"
export type MantineSpacing = MantineSize | (string & {}) | number
export type MantineRadius = MantineSize | (string & {}) | number
export type MantineFontSize = MantineSize | (string & {}) | number
export type MantineLineHeight = MantineSize | (string & {}) | number
export type MantineShadow = MantineSize | (string & {})

const scaleRem = (value: string): string => value === "0rem" ? "0rem" : `calc(${value} * var(--mantine-scale))`

const createConverter = (units: string, shouldScale: boolean) => {
  const converter = (value: unknown): string => {
    if (value === 0 || value === "0") return `0${units}`
    if (typeof value === "number") {
      const val = `${value / 16}${units}`
      return shouldScale ? scaleRem(val) : val
    }
    if (typeof value === "string") {
      if (value === "") return value
      if (value.startsWith("calc(") || value.startsWith("clamp(") || value.includes("rgba(")) return value
      if (value.includes(",")) return value.split(",").map((val) => converter(val)).join(",")
      if (value.includes(" ")) return value.split(" ").map((val) => converter(val)).join(" ")
      const replaced = value.replace("px", "")
      if (!Number.isNaN(Number(replaced))) {
        const val = `${Number(replaced) / 16}${units}`
        return shouldScale ? scaleRem(val) : val
      }
    }
    return value as string
  }
  return converter
}

/** Converts px (number or `"12px"`) to a scaled rem: `rem(16)` is `calc(1rem * var(--mantine-scale))`. */
export const rem: (value: unknown) => string = createConverter("rem", true)
/** Converts px to em, unscaled. */
export const em: (value: unknown) => string = createConverter("em", false)

const getTransformedScaledValue = (value: unknown): unknown =>
  typeof value !== "string" || !value.includes("var(--mantine-scale)")
    ? value
    : value.match(/^calc\((.*?)\)$/)?.[1]?.split("*")[0]?.trim()

/** Mantine's `px`: a CSS length (px, rem, em, scaled rem) as a number of px; calc/var stay strings. */
export const px = (value: unknown): number | string => {
  const transformed = getTransformedScaledValue(value)
  if (typeof transformed === "number") return transformed
  if (typeof transformed === "string") {
    if (transformed.includes("calc") || transformed.includes("var")) return transformed
    if (transformed.includes("px")) return Number(transformed.replace("px", ""))
    if (transformed.includes("rem")) return Number(transformed.replace("rem", "")) * 16
    if (transformed.includes("em")) return Number(transformed.replace("em", "")) * 16
    return Number(transformed)
  }
  return Number.NaN
}

/** Mantine's `isNumberLike`: numbers, and strings that start like a CSS length or function. */
export const isNumberLike = (value: unknown): boolean => {
  if (typeof value === "number") return true
  if (typeof value === "string") {
    if (value.startsWith("calc(") || value.startsWith("var(") || (value.includes(" ") && value.trim() !== "")) {
      return true
    }
    const cssUnitsRegex =
      /^[+-]?[0-9]+(\.[0-9]+)?(px|em|rem|ex|ch|lh|rlh|vw|vh|vmin|vmax|vb|vi|svw|svh|lvw|lvh|dvw|dvh|cm|mm|in|pt|pc|q|cqw|cqh|cqi|cqb|cqmin|cqmax|%)?$/
    const values = value.trim().split(/\s+/)
    return values.every((val) => cssUnitsRegex.test(val))
  }
  return false
}

export const getSize = (
  size: unknown,
  prefix = "size",
  convertToRem = true
): string | undefined => {
  if (size === undefined) return undefined
  // Unconverted, a number-like size is returned as given, as Mantine does
  // (a number stays a number; CSS writes it the same).
  return isNumberLike(size) ? (convertToRem ? rem(size) : size as string) : `var(--${prefix}-${String(size)})`
}

export const getSpacing = (size: unknown): string | undefined => getSize(size, "mantine-spacing")

export const getRadius = (size: unknown): string | undefined =>
  size === undefined ? "var(--mantine-radius-default)" : getSize(size, "mantine-radius")

export const getFontSize = (size: unknown): string | undefined => getSize(size, "mantine-font-size")

export const getLineHeight = (size: unknown): string | undefined => getSize(size, "mantine-line-height", false)

export const getShadow = (size: unknown): string | undefined =>
  !size ? undefined : getSize(size, "mantine-shadow", false)
