/**
 * NumberFormatter — Mantine `NumberFormatter` on Effect UI: a number written
 * as text, with prefix, suffix, thousands grouping and decimal scale.
 *
 * Upstream: `@mantine/core/components/NumberFormatter`, which renders
 * `react-number-format`'s `NumericFormat` with `displayType="text"`: a
 * `<span>` holding the formatted value, and nothing when `value` is
 * undefined. The formatting is that library's (5.4.5) `format`,
 * `removeFormatting`, `roundToPrecision` and `toNumericString`, ported line
 * by line and exported as `formatNumber`.
 *
 *   NumberFormatter(h, { value: 1234567.891, prefix: "$ ", thousandSeparator: true, decimalScale: 2 })
 *   // <span>$ 1,234,567.89</span>
 *
 * The returned builder is the `<span>`, already holding the text; with no
 * `value` it is an empty text node.
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { type ThemeProps, useProps } from "../core/styles.ts"

export interface NumberFormatterValueOptions {
  /** Defaults to `true`. */
  readonly allowNegative?: boolean | undefined
  /** Digits kept after the decimal separator. */
  readonly decimalScale?: number | undefined
  /** Defaults to `.`. */
  readonly decimalSeparator?: string | undefined
  /** Pads the decimals with zeros up to `decimalScale`. */
  readonly fixedDecimalScale?: boolean | undefined
  readonly prefix?: string | undefined
  readonly suffix?: string | undefined
  /** Defaults to `thousand`. */
  readonly thousandsGroupStyle?: "thousand" | "lakh" | "wan" | "none" | undefined
  /** `true` is `,`. */
  readonly thousandSeparator?: string | boolean | undefined
}

export interface NumberFormatterOptions extends NumberFormatterValueOptions, ThemeProps {
  /** The value to format. Nothing renders when it's undefined. */
  readonly value?: number | string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly id?: string | undefined
}

const charIsNumber = (char: string | undefined) => !!(char || "").match(/\d/)

const isNotValidValue = (value: unknown) =>
  value === null || value === undefined || (typeof value === "number" && (isNaN(value) || !isFinite(value)))

const escapeRegExp = (str: string) => str.replace(/[-[\]/{}()*+?.\\^$|]/g, "\\$&")

const getThousandsGroupRegex = (style: string) => {
  switch (style) {
    case "lakh":
      return /(\d+?)(?=(\d\d)+(\d)(?!\d))(\.\d+)?/g
    case "wan":
      return /(\d)(?=(\d{4})+(?!\d))/g
    default:
      return /(\d)(?=(\d{3})+(?!\d))/g
  }
}

const applyThousandSeparator = (str: string, separator: string, style: string) => {
  let index = str.search(/[1-9]/)
  index = index === -1 ? str.length : index
  return str.substring(0, index) + str.substring(index, str.length).replace(getThousandsGroupRegex(style), "$1" + separator)
}

const splitDecimal = (numStr: string, allowNegative = true) => {
  const hasNegation = numStr[0] === "-"
  const addNegation = hasNegation && allowNegative
  const parts = numStr.replace("-", "").split(".")
  return { beforeDecimal: parts[0]!, afterDecimal: parts[1] || "", hasNegation, addNegation }
}

const limitToScale = (numStr: string, scale: number, fixedDecimalScale: boolean) => {
  let str = ""
  const filler = fixedDecimalScale ? "0" : ""
  for (let i = 0; i <= scale - 1; i++) str += numStr[i] || filler
  return str
}

const toNumericString = (num: number) => {
  let value = num + ""
  const sign = value[0] === "-" ? "-" : ""
  if (sign) value = value.substring(1)
  let [coefficient = "", exponentText] = value.split(/[eE]/g)
  const exponent = Number(exponentText)
  if (!exponent) return sign + coefficient
  coefficient = coefficient.replace(".", "")
  const decimalIndex = 1 + exponent
  const length = coefficient.length
  if (decimalIndex < 0) coefficient = "0." + "0".repeat(Math.abs(decimalIndex)) + coefficient
  else if (decimalIndex >= length) coefficient = coefficient + "0".repeat(decimalIndex - length)
  else coefficient = (coefficient.substring(0, decimalIndex) || "0") + "." + coefficient.substring(decimalIndex)
  return sign + coefficient
}

const roundToPrecision = (numStr: string, scale: number, fixedDecimalScale: boolean) => {
  if (["", "-"].indexOf(numStr) !== -1) return numStr
  const shouldHaveDecimalSeparator = (numStr.indexOf(".") !== -1 || fixedDecimalScale) && scale
  const { beforeDecimal, afterDecimal, hasNegation } = splitDecimal(numStr)
  const floatValue = parseFloat(`0.${afterDecimal || "0"}`)
  const floatValueStr = afterDecimal.length <= scale ? `0.${afterDecimal}` : floatValue.toFixed(scale)
  const roundedDecimalParts = floatValueStr.split(".")
  let intPart = beforeDecimal
  if (beforeDecimal && Number(roundedDecimalParts[0])) {
    intPart = beforeDecimal.split("").reverse().reduce((roundedStr, current, idx) =>
      roundedStr.length > idx
        ? (Number(roundedStr[0]) + Number(current)).toString() + roundedStr.substring(1, roundedStr.length)
        : current + roundedStr, roundedDecimalParts[0]!)
  }
  const decimalPart = limitToScale(roundedDecimalParts[1] || "", scale, fixedDecimalScale)
  return `${hasNegation ? "-" : ""}${intPart}${shouldHaveDecimalSeparator ? "." : ""}${decimalPart}`
}

const getSeparators = (props: NumberFormatterValueOptions) => {
  const decimalSeparator = props.decimalSeparator ?? "."
  const thousandSeparator = props.thousandSeparator === true ? "," : props.thousandSeparator
  return { decimalSeparator, thousandSeparator, allowedDecimalSeparators: [decimalSeparator, "."] }
}

const format = (numStr: string, props: NumberFormatterValueOptions) => {
  const { decimalScale, fixedDecimalScale, prefix = "", suffix = "", allowNegative } = props
  const thousandsGroupStyle = props.thousandsGroupStyle ?? "thousand"
  if (numStr === "" || numStr === "-") return numStr
  const { thousandSeparator, decimalSeparator } = getSeparators(props)
  const hasDecimalSeparator = (decimalScale !== 0 && numStr.indexOf(".") !== -1) || (decimalScale && fixedDecimalScale)
  let { beforeDecimal, afterDecimal, addNegation } = splitDecimal(numStr, allowNegative)
  if (decimalScale !== undefined) afterDecimal = limitToScale(afterDecimal, decimalScale, !!fixedDecimalScale)
  if (thousandSeparator) beforeDecimal = applyThousandSeparator(beforeDecimal, thousandSeparator, thousandsGroupStyle)
  if (prefix) beforeDecimal = prefix + beforeDecimal
  if (suffix) afterDecimal = afterDecimal + suffix
  if (addNegation) beforeDecimal = "-" + beforeDecimal
  return beforeDecimal + ((hasDecimalSeparator && decimalSeparator) || "") + afterDecimal
}

const handleNegation = (value: string, allowNegative: boolean | undefined) => {
  const hasNegation = /(-)/.test(value)
  const removeNegation = /(-)(.)*(-)/.test(value)
  value = value.replace(/-/g, "")
  return hasNegation && !removeNegation && allowNegative ? "-" + value : value
}

/** `removeFormatting` for a value set from props (react-number-format's default change meta). */
const removeFormatting = (input: string, props: NumberFormatterValueOptions) => {
  const { allowNegative, prefix = "", suffix = "", decimalScale } = props
  let value = input
  let start = 0
  let end = value.length
  const { allowedDecimalSeparators, decimalSeparator } = getSeparators(props)
  if (charIsNumber(value) && (value === prefix || value === suffix)) return value
  if (end - start === 1 && allowedDecimalSeparators.indexOf(value[start]!) !== -1) {
    const separator = decimalScale === 0 ? "" : decimalSeparator
    value = value.substring(0, start) + separator + value.substring(start + 1, value.length)
  }
  let hasNegation = false
  let charsToRemove = 0
  if (prefix.startsWith("-")) hasNegation = false
  else if (value.startsWith("--")) charsToRemove = 2
  else if (suffix.startsWith("-") && value.length === suffix.length) hasNegation = false
  else if (value[0] === "-") hasNegation = true
  if (hasNegation) charsToRemove = 1
  if (charsToRemove) {
    value = value.substring(charsToRemove)
    start -= charsToRemove
    end -= charsToRemove
  }
  let startIndex = 0
  if (value.startsWith(prefix)) startIndex += prefix.length
  else if (start < prefix.length) startIndex = start
  value = value.substring(startIndex)
  end -= startIndex
  let endIndex = value.length
  const suffixStartIndex = value.length - suffix.length
  if (value.endsWith(suffix)) endIndex = suffixStartIndex
  else if (end > suffixStartIndex) endIndex = end
  else if (end > value.length - suffix.length) endIndex = end
  value = value.substring(0, endIndex)
  value = handleNegation(hasNegation ? `-${value}` : value, allowNegative)
  value = (value.match(new RegExp(`(^-)|[0-9]|${escapeRegExp(decimalSeparator)}`, "g")) || []).join("")
  const firstIndex = value.indexOf(decimalSeparator)
  value = value.replace(new RegExp(escapeRegExp(decimalSeparator), "g"), (_match, index: number) =>
    index === firstIndex ? "." : "")
  return value
}

const isNumericString = (value: unknown, prefix: string, suffix: string) =>
  value === "" ||
  (!prefix.match(/\d/) && !suffix.match(/\d/) && typeof value === "string" && !isNaN(Number(value)))

/**
 * The text `NumericFormat` shows for `value` with `displayType="text"`:
 * react-number-format's validation, rounding and `format`.
 */
export const formatNumber = (value: number | string | undefined, options: NumberFormatterValueOptions = {}): string => {
  const { thousandSeparator, decimalSeparator } = getSeparators(options)
  const prefix = options.prefix ?? ""
  let allowNegative = options.allowNegative ?? true
  if (thousandSeparator === decimalSeparator) {
    throw new Error(
      `\n        Decimal separator can't be same as thousand separator.\n        thousandSeparator: ${thousandSeparator} (thousandSeparator = {true} is same as thousandSeparator = ",")\n        decimalSeparator: ${decimalSeparator} (default value for decimalSeparator is .)\n     `
    )
  }
  if (prefix.startsWith("-") && allowNegative) allowNegative = false
  const props = { ...options, allowNegative }
  const suffix = options.suffix ?? ""
  const valueIsNumericString = isNumericString(value, prefix, suffix) || typeof value === "number"
  let incoming: number | string | undefined = value
  if (!isNotValidValue(incoming)) {
    if (typeof incoming === "number") incoming = toNumericString(incoming)
    if (valueIsNumericString && typeof options.decimalScale === "number") {
      incoming = roundToPrecision(incoming as string, options.decimalScale, Boolean(options.fixedDecimalScale))
    }
  }
  if (isNotValidValue(incoming)) return ""
  if (typeof incoming === "number" || valueIsNumericString) return format(String(incoming), props)
  return format(removeFormatting(incoming as string, props), props)
}

export const NumberFormatter = <Msg>(h: Html.H<Msg>, options: NumberFormatterOptions = {}) => {
  const { value, theme: _theme, className, style, id, ...format } = useProps("NumberFormatter", null, options)
  if (value === undefined) return h.text("")
  return h.span.class(className ?? "").style(style ?? {}).attrs({ id }).children(formatNumber(value, format))
}
