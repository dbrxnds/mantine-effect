/**
 * NumberInput — Mantine `NumberInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/NumberInput` (Mantine 9): `InputBase`
 * with react-number-format's `NumericFormat` as the field and up/down
 * controls in the right section. Same DOM, classes, ids, ARIA wiring and CSS
 * variables (see `Input.ts`).
 *
 * The value is controlled: `value` (a number, a bigint, or the string being
 * typed, `""` when empty) comes in, and `onChange` gets what Mantine's
 * `onChange` gets: a number once the text is a complete number, else the
 * text without its formatting (`"1."`, `"-"`, `"0.10"`). Its second argument
 * is what Mantine's `onValueChange` gets (`formattedValue`, `value`,
 * `floatValue`) plus the `source` of the change and, for a step that hit a
 * bound, `reached` (Mantine's `onMinReached`/`onMaxReached`).
 *
 *   NumberInput(h, { label: "Price", value: model.price, prefix: "$", thousandSeparator: ",", decimalScale: 2,
 *     onChange: (price) => Msg.UpdatedPrice({ price }) })
 *
 * Formatting is react-number-format's, ported line by line: `prefix`,
 * `suffix`, `thousandSeparator` (with `thousandsGroupStyle`),
 * `decimalSeparator`, `allowedDecimalSeparators`, `decimalScale`,
 * `fixedDecimalScale`, `allowNegative`, `allowDecimal`, `allowLeadingZeros`
 * and `isAllowed`. ArrowUp/ArrowDown and the controls step by `step` within
 * `min`/`max` with Mantine's precision rules; `clampBehavior: "blur"` clamps
 * when the field loses focus and `"strict"` refuses out-of-range text.
 *
 * What needs the DOM is the `TrackNumberInput` mount on the field: the
 * caret (kept out of the prefix and suffix, moved over separators on
 * Backspace/Delete, placed after a formatted edit as react-number-format
 * places it), paste normalization (`"1.234,5"` → `1234.5`), Backspace at
 * the start, `selectAllOnFocus`, focusing the field when a control is
 * pressed, and stepping again while a control is held (`stepHoldDelay`,
 * `stepHoldInterval`). A scene of a component that renders an interactive
 * NumberInput acknowledges it with `expectMount(TrackNumberInput({ ... }))`.
 *
 * Bigint mode: a `bigint` value, or bigint `min`/`max`/`step`/`startValue`,
 * steps and parses as bigint, as Mantine's mode for a bigint value.
 *
 * Declared divergences:
 * - State ownership (1): no `defaultValue`, `handlersRef` or `ref`. Mantine
 *   infers bigint mode from the first value and remembers it in a ref; here
 *   the value's or the bounds' type decides on every render. One event sends
 *   one message, so Mantine's `onValueChange`, `onMinReached` and
 *   `onMaxReached` ride along as `onChange`'s second argument, and a blur
 *   that clamps or trims sends `onChange` (`source: "blur"`) instead of
 *   `onBlur`.
 * Those of `Input.ts` too.
 */
import { Mount } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { NumberInputClasses } from "../core/classes.ts"
import { applyBox, createStyles, cx } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSize } from "../core/units.ts"
import { inlineUnstyledButtonStyles } from "./InlineInput.ts"
import {
  type InputBaseOptions,
  type InputBaseSelector,
  present,
  renderInputBase,
  textFieldAttrs,
  useInputProps
} from "./Input.ts"

export type NumberInputSelector = InputBaseSelector | "controls" | "control"
export type NumberInputValue = number | string | bigint
export type ThousandsGroupStyle = "thousand" | "lakh" | "wan" | "none"

/** Mantine's `onValueChange` payload, with where the change came from. */
export interface NumberInputChangeDetails {
  readonly formattedValue: string
  /** The value without formatting, as a numeric string. */
  readonly value: string
  readonly floatValue: number | undefined
  readonly source: "event" | "increment" | "decrement" | "blur" | "paste"
  /** A step went past this bound and stopped at it (Mantine's `onMinReached`/`onMaxReached`). */
  readonly reached?: "min" | "max" | undefined
}

/** react-number-format's `isAllowed` argument. */
export interface NumberFormatValues {
  readonly formattedValue: string
  readonly value: string
  readonly floatValue: number | undefined
}

export interface NumberInputOptions<Msg> extends
  Omit<
    InputBaseOptions<Msg>,
    "component" | "children" | "type" | "value" | "onChange" | "classNames" | "styles" | "attributes" | "vars"
  >
{
  readonly classNames?: Partial<Record<NumberInputSelector, string>> | undefined
  readonly styles?: Partial<Record<NumberInputSelector, Html.Style>> | undefined
  readonly attributes?: Partial<Record<NumberInputSelector, Readonly<Record<string, string | undefined>>>> | undefined
  readonly vars?: ((theme: MantineTheme, props: any) => Partial<Record<NumberInputSelector, any>>) | undefined
  readonly value?: NumberInputValue | undefined
  /** Gets a number (a bigint in bigint mode) once the text is a complete number, else the text. */
  readonly onChange?: ((value: NumberInputValue, details: NumberInputChangeDetails) => NoInfer<Msg> | undefined) | undefined
  readonly min?: number | bigint | undefined
  readonly max?: number | bigint | undefined
  /** Default `1`. */
  readonly step?: number | bigint | undefined
  /** The value the first step starts from when the field is empty. Default `0`. */
  readonly startValue?: number | bigint | undefined
  /** Default `"blur"`. */
  readonly clampBehavior?: "strict" | "blur" | "none" | undefined
  /** Default `true`. */
  readonly allowDecimal?: boolean | undefined
  /** Default `true`. */
  readonly allowNegative?: boolean | undefined
  /** Digits kept after the decimal separator. */
  readonly decimalScale?: number | undefined
  /** Pads the decimals to `decimalScale`. */
  readonly fixedDecimalScale?: boolean | undefined
  /** Default `"."`. */
  readonly decimalSeparator?: string | undefined
  /** Characters typed as the decimal separator. Default `[".", ","]`. */
  readonly allowedDecimalSeparators?: ReadonlyArray<string> | undefined
  /** `true` is `","`. */
  readonly thousandSeparator?: string | boolean | undefined
  /** Default `"thousand"`. */
  readonly thousandsGroupStyle?: ThousandsGroupStyle | undefined
  readonly prefix?: string | undefined
  readonly suffix?: string | undefined
  /** Refuses an edit when it returns `false`. */
  readonly isAllowed?: ((values: NumberFormatValues) => boolean) | undefined
  /** Default `true`. */
  readonly allowLeadingZeros?: boolean | undefined
  /** Default `true`. */
  readonly trimLeadingZeroesOnBlur?: boolean | undefined
  /** ArrowUp/ArrowDown step the value. Default `true`. */
  readonly withKeyboardEvents?: boolean | undefined
  readonly hideControls?: boolean | undefined
  /** Selects the text when the field gets focus. */
  readonly selectAllOnFocus?: boolean | undefined
  /** Milliseconds a held control waits before it repeats. Needs `stepHoldInterval`. */
  readonly stepHoldDelay?: number | undefined
  /** Milliseconds between repeats, or a function of the steps so far. Needs `stepHoldDelay`. */
  readonly stepHoldInterval?: number | ((stepCount: number) => number) | undefined
}

const defaults: Partial<NumberInputOptions<unknown>> = {
  size: "sm",
  step: 1,
  clampBehavior: "blur",
  allowDecimal: true,
  allowNegative: true,
  withKeyboardEvents: true,
  allowLeadingZeros: true,
  trimLeadingZeroesOnBlur: true,
  startValue: 0,
  allowedDecimalSeparators: [".", ","]
}

export const numberInputVars = (_: MantineTheme, { size }: { readonly size?: unknown }) => ({
  controls: { "--ni-chevron-size": getSize(size, "ni-chevron-size") }
})

// ---------------------------------------------------------------------------
// react-number-format's NumericFormat, as pure functions
// ---------------------------------------------------------------------------

/** The formatting options of `NumericFormat`. */
export interface NumericFormatOptions {
  readonly prefix?: string | undefined
  readonly suffix?: string | undefined
  readonly thousandSeparator?: string | boolean | undefined
  readonly thousandsGroupStyle?: ThousandsGroupStyle | undefined
  readonly decimalSeparator?: string | undefined
  readonly allowedDecimalSeparators?: ReadonlyArray<string> | undefined
  readonly decimalScale?: number | undefined
  readonly fixedDecimalScale?: boolean | undefined
  readonly allowNegative?: boolean | undefined
}

interface ChangeRange {
  readonly from: { readonly start: number; readonly end: number }
  readonly to: { readonly start: number; readonly end: number }
}

interface ChangeMeta extends ChangeRange {
  readonly lastValue: string
}

const charIsNumber = (char: string | undefined) => /\d/.test(char ?? "")
const escapeRegExp = (str: string) => str.replace(/[-[\]/{}()*+?.\\^$|]/g, "\\$&")

const thousandsGroupRegex = (style: ThousandsGroupStyle | undefined) =>
  style === "lakh"
    ? /(\d+?)(?=(\d\d)+(\d)(?!\d))(\.\d+)?/g
    : style === "wan"
    ? /(\d)(?=(\d{4})+(?!\d))/g
    : /(\d)(?=(\d{3})+(?!\d))/g

const applyThousandSeparator = (str: string, separator: string, style: ThousandsGroupStyle | undefined) => {
  let index = str.search(/[1-9]/)
  index = index === -1 ? str.length : index
  return str.substring(0, index) + str.substring(index).replace(thousandsGroupRegex(style), "$1" + separator)
}

const splitDecimal = (numStr: string, allowNegative = true) => {
  const hasNegation = numStr[0] === "-"
  const addNegation = hasNegation && allowNegative
  const parts = numStr.replace("-", "").split(".")
  return { beforeDecimal: parts[0]!, afterDecimal: parts[1] || "", hasNegation, addNegation }
}

/** react-number-format's `fixLeadingZero`. */
export const fixLeadingZero = (numStr: string): string => {
  if (!numStr) return numStr
  const negative = numStr[0] === "-"
  const parts = (negative ? numStr.substring(1) : numStr).split(".")
  const before = parts[0]!.replace(/^0+/, "") || "0"
  const after = parts[1] || ""
  return `${negative ? "-" : ""}${before}${after ? `.${after}` : ""}`
}

const limitToScale = (numStr: string, scale: number, fixed: boolean) => {
  let str = ""
  for (let i = 0; i <= scale - 1; i++) str += numStr[i] || (fixed ? "0" : "")
  return str
}

/** react-number-format's `toNumericString`: a number without exponent notation. */
export const toNumericString = (num: number | string): string => {
  let value = num + ""
  const sign = value[0] === "-" ? "-" : ""
  if (sign) value = value.substring(1)
  let [coefficient = "", exponentStr] = value.split(/[eE]/g)
  const exponent = Number(exponentStr)
  if (!exponent) return sign + coefficient
  coefficient = coefficient.replace(".", "")
  const decimalIndex = 1 + exponent
  const length = coefficient.length
  if (decimalIndex < 0) coefficient = "0." + "0".repeat(Math.abs(decimalIndex)) + coefficient
  else if (decimalIndex >= length) coefficient = coefficient + "0".repeat(decimalIndex - length)
  else coefficient = (coefficient.substring(0, decimalIndex) || "0") + "." + coefficient.substring(decimalIndex)
  return sign + coefficient
}

/** react-number-format's `roundToPrecision`. */
export const roundToPrecision = (numStr: string, scale: number, fixed: boolean): string => {
  if (numStr === "" || numStr === "-") return numStr
  const withSeparator = (numStr.indexOf(".") !== -1 || fixed) && scale
  const { beforeDecimal, afterDecimal, hasNegation } = splitDecimal(numStr)
  const floatValue = parseFloat(`0.${afterDecimal || "0"}`)
  const floatStr = afterDecimal.length <= scale ? `0.${afterDecimal}` : floatValue.toFixed(scale)
  const rounded = floatStr.split(".")
  let intPart = beforeDecimal
  if (beforeDecimal && Number(rounded[0])) {
    intPart = beforeDecimal.split("").reverse().reduce((roundedStr, current, idx) =>
      roundedStr.length > idx
        ? (Number(roundedStr[0]) + Number(current)).toString() + roundedStr.substring(1)
        : current + roundedStr, rounded[0]!)
  }
  const decimalPart = limitToScale(rounded[1] || "", scale, fixed)
  return `${hasNegation ? "-" : ""}${intPart}${withSeparator ? "." : ""}${decimalPart}`
}

const separatorsOf = (options: NumericFormatOptions) => {
  const decimalSeparator = options.decimalSeparator ?? "."
  const thousandSeparator = options.thousandSeparator === true
    ? ","
    : options.thousandSeparator === false
    ? undefined
    : options.thousandSeparator
  return {
    decimalSeparator,
    thousandSeparator,
    allowedDecimalSeparators: options.allowedDecimalSeparators ?? [decimalSeparator, "."]
  }
}

/** react-number-format's `numericFormatter`: a numeric string, formatted. */
export const numericFormatter = (numStr: string, options: NumericFormatOptions): string => {
  const { decimalScale, fixedDecimalScale, prefix = "", suffix = "" } = options
  if (numStr === "" || numStr === "-") return numStr
  const { thousandSeparator, decimalSeparator } = separatorsOf(options)
  const hasDecimalSeparator = (decimalScale !== 0 && numStr.indexOf(".") !== -1) || (decimalScale && fixedDecimalScale)
  let { beforeDecimal, afterDecimal, addNegation } = splitDecimal(numStr, options.allowNegative)
  if (decimalScale !== undefined) afterDecimal = limitToScale(afterDecimal, decimalScale, !!fixedDecimalScale)
  if (thousandSeparator) {
    beforeDecimal = applyThousandSeparator(beforeDecimal, thousandSeparator, options.thousandsGroupStyle)
  }
  if (prefix) beforeDecimal = prefix + beforeDecimal
  if (suffix) afterDecimal = afterDecimal + suffix
  if (addNegation) beforeDecimal = "-" + beforeDecimal
  return beforeDecimal + ((hasDecimalSeparator && decimalSeparator) || "") + afterDecimal
}

const handleNegation = (value: string, allowNegative: boolean | undefined) => {
  const hasNegation = /(-)/.test(value)
  const doubleNegation = /(-)(.)*(-)/.test(value)
  value = value.replace(/-/g, "")
  return hasNegation && !doubleNegation && allowNegative ? "-" + value : value
}

/** react-number-format's `findChangeRange`: which characters an edit changed. */
export const findChangeRange = (prevValue: string, newValue: string): ChangeRange => {
  let i = 0
  let j = 0
  const prevLength = prevValue.length
  const newLength = newValue.length
  while (prevValue[i] === newValue[i] && i < prevLength) i++
  while (
    prevValue[prevLength - 1 - j] === newValue[newLength - 1 - j] && newLength - j > i && prevLength - j > i
  ) j++
  return { from: { start: i, end: prevLength - j }, to: { start: i, end: newLength - j } }
}

const defaultChangeMeta = (value: string): ChangeMeta => ({
  from: { start: 0, end: 0 },
  to: { start: 0, end: value.length },
  lastValue: ""
})

/** react-number-format's `removeNumericFormat`: the numeric string a typed value holds. */
export const removeNumericFormat = (
  input: string,
  changeMeta: ChangeMeta | undefined,
  options: NumericFormatOptions
): string => {
  const meta = changeMeta ?? defaultChangeMeta(input)
  const { allowNegative, decimalScale, prefix = "", suffix = "" } = options
  const { from, to } = meta
  let value = input
  let start = to.start
  let end = to.end
  const { allowedDecimalSeparators, decimalSeparator } = separatorsOf(options)
  const isBeforeDecimalSeparator = value[end] === decimalSeparator
  if (charIsNumber(value) && (value === prefix || value === suffix) && meta.lastValue === "") return value
  if (end - start === 1 && allowedDecimalSeparators.indexOf(value[start]!) !== -1) {
    const separator = decimalScale === 0 ? "" : decimalSeparator
    value = value.substring(0, start) + separator + value.substring(start + 1)
  }
  const stripNegation = (v: string, s: number, e: number) => {
    let hasNegation = false
    let hasDoubleNegation = false
    if (prefix.startsWith("-")) hasNegation = false
    else if (v.startsWith("--")) {
      hasNegation = false
      hasDoubleNegation = true
    } else if (suffix.startsWith("-") && v.length === suffix.length) hasNegation = false
    else if (v[0] === "-") hasNegation = true
    let remove = hasNegation ? 1 : 0
    if (hasDoubleNegation) remove = 2
    if (remove) {
      v = v.substring(remove)
      s -= remove
      e -= remove
    }
    return { value: v, start: s, end: e, hasNegation }
  }
  const toMeta = stripNegation(value, start, end)
  const hasNegation = toMeta.hasNegation
  value = toMeta.value
  start = toMeta.start
  end = toMeta.end
  const fromMeta = stripNegation(meta.lastValue, from.start, from.end)
  const lastValue = fromMeta.value
  const updatedSuffixPart = value.substring(start, end)
  if (
    value.length && lastValue.length &&
    (fromMeta.start > lastValue.length - suffix.length || fromMeta.end < prefix.length) &&
    !(updatedSuffixPart && suffix.startsWith(updatedSuffixPart))
  ) value = lastValue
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
  value = value.replace(
    new RegExp(escapeRegExp(decimalSeparator), "g"),
    (_match, index: number) => index === firstIndex ? "." : ""
  )
  const split = splitDecimal(value, allowNegative)
  if (
    to.end - to.start < from.end - from.start && split.beforeDecimal === "" && isBeforeDecimalSeparator &&
    !parseFloat(split.afterDecimal)
  ) value = split.addNegation ? "-" : ""
  return value
}

/** react-number-format's `getNumericCaretBoundary`: where the caret may stand. */
export const getCaretBoundary = (formattedValue: string, options: NumericFormatOptions): Array<boolean> => {
  const prefix = options.prefix ?? ""
  const suffix = options.suffix ?? ""
  const boundary = Array.from({ length: formattedValue.length + 1 }, () => true)
  const hasNegation = formattedValue[0] === "-"
  boundary.fill(false, 0, Math.min(prefix.length + (hasNegation ? 1 : 0), formattedValue.length))
  const length = formattedValue.length
  boundary.fill(false, length - suffix.length + 1, length + 1)
  return boundary
}

/** react-number-format's `getCaretPosInBoundary`. */
export const getCaretPosInBoundary = (
  value: string,
  caretPos: number,
  boundary: ReadonlyArray<boolean>,
  direction?: "left" | "right"
): number => {
  const length = value.length
  let pos = Math.min(Math.max(caretPos, 0), length)
  if (direction === "left") {
    while (pos >= 0 && !boundary[pos]) pos--
    if (pos === -1) pos = boundary.indexOf(true)
  } else {
    while (pos <= length && !boundary[pos]) pos++
    if (pos > length) pos = boundary.lastIndexOf(true)
  }
  if (pos === -1) pos = length
  return pos
}

/**
 * react-number-format's `getCaretPosition` with NumericFormat's character
 * rules: where the caret goes once `curValue`, typed with the caret at
 * `curCaretPos`, shows as `newFormattedValue`.
 */
export const getCaretPosition = (
  newFormattedValue: string,
  lastFormattedValue: string,
  curValue: string,
  curCaretPos: number,
  options: NumericFormatOptions
): number => {
  const { decimalSeparator, allowedDecimalSeparators } = separatorsOf(options)
  const boundary = getCaretBoundary(newFormattedValue, options)
  const isValidInputCharacter = (char: string | undefined) => char === decimalSeparator || charIsNumber(char)
  const firstAllowedPosition = boundary.findIndex((b) => b)
  const prefixFormat = newFormattedValue.slice(0, firstAllowedPosition)
  if (!lastFormattedValue && !curValue.startsWith(prefixFormat)) {
    lastFormattedValue = prefixFormat
    curValue = prefixFormat + curValue
    curCaretPos = curCaretPos + prefixFormat.length
  }
  const typed = findChangeRange(lastFormattedValue, curValue).to
  const isCharacterSame = (i: number, j: number) => {
    const curChar = curValue[i]
    const newChar = newFormattedValue[j]
    if (i >= typed.start && i < typed.end && allowedDecimalSeparators.includes(curChar!) && newChar === decimalSeparator) {
      return true
    }
    return curChar === newChar
  }
  const curLength = curValue.length
  const formattedLength = newFormattedValue.length
  const added: Record<number, boolean> = {}
  const indexMap = new Array<number>(curLength)
  for (let i = 0; i < curLength; i++) {
    indexMap[i] = -1
    for (let j = 0; j < formattedLength; j++) {
      if (isCharacterSame(i, j) && added[j] !== true) {
        indexMap[i] = j
        added[j] = true
        break
      }
    }
  }
  let pos = curCaretPos
  while (pos < curLength && (indexMap[pos] === -1 || !isValidInputCharacter(curValue[pos]))) pos++
  const endIndex = pos === curLength || indexMap[pos] === -1 ? formattedLength : indexMap[pos]!
  pos = curCaretPos - 1
  while (pos > 0 && indexMap[pos] === -1) pos--
  const startIndex = pos === -1 || indexMap[pos] === -1 ? 0 : indexMap[pos]! + 1
  const caret = startIndex > endIndex
    ? endIndex
    : curCaretPos - startIndex < endIndex - curCaretPos
    ? startIndex
    : endIndex
  return getCaretPosInBoundary(newFormattedValue, caret, boundary)
}

const isNumericString = (val: string, prefix: string, suffix: string) =>
  val === "" || (!/\d/.test(prefix) && !/\d/.test(suffix) && !Number.isNaN(Number(val)))

/**
 * What the field shows for a controlled value, and the numeric string it
 * holds: `NumericFormat`'s `useInternalValues` for Mantine's value.
 */
export const formatNumberInputValue = (
  value: NumberInputValue | undefined,
  formatOptions: NumericFormatOptions
): { readonly formattedValue: string; readonly numAsString: string } => {
  // NumericFormat allows negatives unless told otherwise.
  const options = { ...formatOptions, allowNegative: formatOptions.allowNegative ?? true }
  if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) {
    return { formattedValue: "", numAsString: "" }
  }
  const raw = typeof value === "bigint" ? value.toString() : value
  const numeric = typeof raw === "number" || isNumericString(raw, options.prefix ?? "", options.suffix ?? "")
  let numAsString = typeof raw === "number" ? toNumericString(raw) : raw
  if (numeric && typeof options.decimalScale === "number") {
    numAsString = roundToPrecision(numAsString, options.decimalScale, Boolean(options.fixedDecimalScale))
  }
  if (!numeric) numAsString = removeNumericFormat(numAsString, undefined, options)
  return { formattedValue: numericFormatter(numAsString, options), numAsString }
}

// ---------------------------------------------------------------------------
// Mantine's value rules
// ---------------------------------------------------------------------------

const leadingDecimalZeroPattern = /^(0\.0*|-0(\.0*)?)$/
const leadingZerosPattern = /^-?0\d+(\.\d+)?\.?$/
const trailingZerosPattern = /\.\d*0$/
const trailingDecimalSeparatorPattern = /^-?\d+\.$/

const isNumberString = (value: unknown): boolean =>
  typeof value === "string" && value !== "" && !Number.isNaN(Number(value))

const canStep = (value: NumberInputValue): boolean =>
  typeof value === "number"
    ? value < Number.MAX_SAFE_INTEGER
    : value === "" || (isNumberString(value) && Number(value) < Number.MAX_SAFE_INTEGER)

const isValidBigIntString = (value: string, allowNegative: boolean) =>
  value !== "" && value !== "-" && (allowNegative || !value.startsWith("-")) && /^-?\d+$/.test(value)

const canStepBigInt = (value: NumberInputValue, allowNegative: boolean) =>
  typeof value === "bigint" || value === "" || (typeof value === "string" && isValidBigIntString(value, allowNegative))

const parseBigIntFromString = (value: string): bigint | null => {
  if (!/^-?\d+$/.test(value)) return null
  try {
    return BigInt(value)
  } catch {
    return null
  }
}

const toBigInt = (value: unknown): bigint | undefined =>
  typeof value === "bigint"
    ? value
    : typeof value === "number" && Number.isFinite(value) && Number.isInteger(value)
    ? BigInt(value)
    : undefined

const clampBigInt = (value: bigint, min: bigint | undefined, max: bigint | undefined) =>
  min !== undefined && value < min ? min : max !== undefined && value > max ? max : value

/** Mantine's `clamp` (`@mantine/hooks`). */
const clamp = (value: number, min: number | undefined, max: number | undefined): number => {
  if (min === undefined && max === undefined) return value
  if (min !== undefined && max === undefined) return Math.max(value, min)
  if (min === undefined && max !== undefined) return Math.min(value, max)
  return Math.min(Math.max(value, min!), max!)
}

const decimalPlaces = (value: NumberInputValue): number => {
  const match = String(value).match(/(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/)
  if (!match) return 0
  return Math.max(0, (match[1] ? match[1].length : 0) - (match[2] ? +match[2] : 0))
}

const isInRange = (value: number | undefined, min: number | undefined, max: number | undefined) =>
  value === undefined || ((min === undefined || value >= min) && (max === undefined || value <= max))

const isValidNumber = (floatValue: number | undefined, value: string) =>
  (typeof floatValue === "number" ? floatValue < Number.MAX_SAFE_INTEGER : !Number.isNaN(Number(floatValue))) &&
  !Number.isNaN(floatValue) && value.replace(".", "").length < 14 && value !== ""

/** The step options of `incrementNumber` and `decrementNumber`. */
export interface NumberStepOptions {
  readonly step?: number | bigint | undefined
  readonly min?: number | bigint | undefined
  readonly max?: number | bigint | undefined
  readonly startValue?: number | bigint | undefined
  readonly allowNegative?: boolean | undefined
  readonly bigint?: boolean | undefined
}

/** A step's result: the new value, and the bound it went past, if any. */
export interface NumberStep {
  readonly value: number | bigint
  readonly formattedValue: string
  readonly reached?: "min" | "max" | undefined
}

/** Mantine's increment: the next value up, or `undefined` when the value can't step. */
export const incrementNumber = (value: NumberInputValue, options: NumberStepOptions): NumberStep | undefined => {
  const allowNegative = options.allowNegative !== false
  if (options.bigint) {
    if (!canStepBigInt(value, allowNegative)) return undefined
    const step = toBigInt(options.step) ?? 1n
    const max = toBigInt(options.max)
    let current: bigint | null = null
    if (typeof value === "bigint") current = value
    else if (typeof value === "string" && value !== "") {
      current = parseBigIntFromString(value)
      if (current === null) return undefined
    }
    if (current === null) {
      const next = clampBigInt(toBigInt(options.startValue) ?? 0n, toBigInt(options.min), max)
      return { value: next, formattedValue: next.toString() }
    }
    const next = current + step
    const reached = max !== undefined && next > max
    const out = reached ? max! : next
    return { value: out, formattedValue: out.toString(), reached: reached ? "max" : undefined }
  }
  if (!canStep(value)) return undefined
  const step = typeof options.step === "number" ? options.step : 1
  const min = typeof options.min === "number" ? options.min : undefined
  const max = typeof options.max === "number" ? options.max : undefined
  const startValue = typeof options.startValue === "number" ? options.startValue : 0
  const precision = Math.max(decimalPlaces(value), decimalPlaces(step))
  const factor = 10 ** precision
  let next: number
  let reached: "max" | undefined
  if (!isNumberString(value) && (typeof value !== "number" || Number.isNaN(value))) {
    next = clamp(startValue, min, max)
  } else {
    const incremented = (Math.round(Number(value) * factor) + Math.round(step * factor)) / factor
    if (max !== undefined && incremented > max) reached = "max"
    next = max !== undefined && incremented > max ? max : incremented
  }
  const formattedValue = next.toFixed(precision)
  return { value: parseFloat(formattedValue), formattedValue, reached }
}

/** Mantine's decrement. */
export const decrementNumber = (value: NumberInputValue, options: NumberStepOptions): NumberStep | undefined => {
  const allowNegative = options.allowNegative !== false
  if (options.bigint) {
    if (!canStepBigInt(value, allowNegative)) return undefined
    const step = toBigInt(options.step) ?? 1n
    const min = toBigInt(options.min) ?? (allowNegative ? undefined : 0n)
    let current: bigint | null = null
    if (typeof value === "bigint") current = value
    else if (typeof value === "string" && value !== "") {
      current = parseBigIntFromString(value)
      if (current === null) return undefined
    }
    if (current === null) {
      const next = clampBigInt(toBigInt(options.startValue) ?? 0n, min, toBigInt(options.max))
      return { value: next, formattedValue: next.toString() }
    }
    const next = current - step
    const reached = min !== undefined && next < min
    const out = reached ? min! : next
    return { value: out, formattedValue: out.toString(), reached: reached ? "min" : undefined }
  }
  if (!canStep(value)) return undefined
  const step = typeof options.step === "number" ? options.step : 1
  const max = typeof options.max === "number" ? options.max : undefined
  const startValue = typeof options.startValue === "number" ? options.startValue : 0
  const min = typeof options.min === "number" ? options.min : !allowNegative ? 0 : Number.MIN_SAFE_INTEGER
  const precision = Math.max(decimalPlaces(value), decimalPlaces(step))
  const factor = 10 ** precision
  let next: number
  let reached: "min" | undefined
  if ((!isNumberString(value) && typeof value !== "number") || Number.isNaN(value)) {
    next = clamp(startValue, min, max)
  } else {
    const decremented = (Math.round(Number(value) * factor) - Math.round(step * factor)) / factor
    if (decremented < min) reached = "min"
    next = decremented < min ? min : decremented
  }
  const formattedValue = next.toFixed(precision)
  return { value: parseFloat(formattedValue), formattedValue, reached }
}

/** Everything that turns typed text into Mantine's value. */
export interface NumberInputParseOptions extends NumericFormatOptions {
  readonly allowLeadingZeros?: boolean | undefined
  readonly clampBehavior?: "strict" | "blur" | "none" | undefined
  readonly min?: number | bigint | undefined
  readonly max?: number | bigint | undefined
  readonly isAllowed?: ((values: NumberFormatValues) => boolean) | undefined
  readonly bigint?: boolean | undefined
}

/** What an edit of the field gives: the new value and the payload, or `undefined` when it's refused. */
export interface NumberInputEdit {
  readonly value: NumberInputValue
  readonly formattedValue: string
  readonly numAsString: string
  readonly floatValue: number | undefined
}

/**
 * NumericFormat's `formatInputValue` and Mantine's `handleValueChange`: the
 * value an edit gives, from the text the field holds after it and the text
 * it showed before. `undefined` when `isAllowed` (or `"strict"` clamping)
 * refuses it.
 */
export const parseNumberInput = (
  inputValue: string,
  lastFormattedValue: string,
  parseOptions: NumberInputParseOptions
): NumberInputEdit | undefined => {
  const options = { ...parseOptions, allowNegative: parseOptions.allowNegative ?? true }
  const meta: ChangeMeta = { ...findChangeRange(lastFormattedValue, inputValue), lastValue: lastFormattedValue }
  let numAsString = removeNumericFormat(inputValue, meta, options)
  const formattedValue = numericFormatter(numAsString, options)
  numAsString = removeNumericFormat(formattedValue, undefined, options)
  const parsedFloat = parseFloat(numAsString)
  const floatValue = Number.isNaN(parsedFloat) ? undefined : parsedFloat
  const values = { formattedValue, value: numAsString, floatValue }
  if (options.isAllowed && !options.isAllowed(values)) return undefined
  if (options.clampBehavior === "strict") {
    if (!options.bigint) {
      const min = typeof options.min === "number" ? options.min : undefined
      const max = typeof options.max === "number" ? options.max : undefined
      if (!isInRange(floatValue, min, max)) return undefined
    } else if (numAsString !== "" && numAsString !== "-") {
      const parsed = parseBigIntFromString(numAsString)
      const min = toBigInt(options.min)
      const max = toBigInt(options.max)
      if (parsed !== null && ((min !== undefined && parsed < min) || (max !== undefined && parsed > max))) return undefined
    }
  }
  const allowLeadingZeros = options.allowLeadingZeros !== false
  let value: NumberInputValue
  if (options.bigint) {
    value = !isValidBigIntString(numAsString, options.allowNegative !== false) ||
        (allowLeadingZeros && leadingZerosPattern.test(numAsString))
      ? numAsString
      : parseBigIntFromString(numAsString) ?? numAsString
  } else {
    value = isValidNumber(floatValue, numAsString) &&
        !leadingDecimalZeroPattern.test(numAsString) &&
        !(allowLeadingZeros ? leadingZerosPattern.test(numAsString) : false) &&
        !trailingZerosPattern.test(numAsString) &&
        !trailingDecimalSeparatorPattern.test(numAsString)
      ? floatValue!
      : numAsString
  }
  return { value, formattedValue, numAsString, floatValue }
}

const withTrailingSeparator = (value: number, trailing: boolean): NumberInputValue => trailing ? `${value}.` : value

/** Mantine's `sanitizeInputOnBlur`. */
const sanitizeInputOnBlur = (value: string, options: {
  readonly min: number | undefined
  readonly max: number | undefined
  readonly trim: boolean
  readonly clamp: boolean
}): NumberInputValue => {
  const trailing = trailingDecimalSeparatorPattern.test(value)
  const trimmed = options.trim ? value.replace(/^0+(?=\d)/, "") : value
  const parsed = parseFloat(trimmed)
  if (Number.isNaN(parsed)) return trimmed
  if (!options.clamp) return options.trim ? withTrailingSeparator(parsed, trailing) : value
  const clamped = parsed > Number.MAX_SAFE_INTEGER && options.max !== undefined
    ? options.max
    : clamp(parsed, options.min, options.max)
  if (!options.trim && clamped === parsed) return value
  return withTrailingSeparator(clamped, trailing)
}

/**
 * The value once the field loses focus: NumericFormat's blur (empty text
 * without digits, `allowLeadingZeros: false`, `fixedDecimalScale`), then
 * Mantine's clamp and trim.
 */
export const blurNumberInput = (
  value: NumberInputValue,
  numAsString: string,
  blurOptions: NumberInputParseOptions & { readonly trimLeadingZeroesOnBlur?: boolean | undefined }
): NumberInputValue => {
  const options = { ...blurOptions, allowNegative: blurOptions.allowNegative ?? true }
  // NumericFormat's own blur, which Mantine's handleValueChange turns into a value.
  let fixed = numAsString
  if (!fixed.match(/\d/g)) fixed = ""
  if (options.allowLeadingZeros === false) fixed = fixLeadingZero(fixed)
  if (options.fixedDecimalScale && options.decimalScale) {
    fixed = roundToPrecision(fixed, options.decimalScale, options.fixedDecimalScale)
  }
  let first = value
  if (fixed !== numAsString) {
    const edit = parseNumberInput(numericFormatter(fixed, options), numericFormatter(fixed, options), {
      ...options,
      isAllowed: undefined,
      clampBehavior: "none"
    })
    if (edit !== undefined) first = edit.value
  }
  // Mantine's handleBlur works from the value before NumericFormat's change,
  // and its change, when there is one, comes last.
  let sanitized: NumberInputValue = value
  const clampBehavior = options.clampBehavior ?? "blur"
  if (options.bigint) {
    const min = toBigInt(options.min)
    const max = toBigInt(options.max)
    if (clampBehavior === "blur" && typeof sanitized === "bigint") sanitized = clampBigInt(sanitized, min, max)
    if (options.trimLeadingZeroesOnBlur !== false && typeof sanitized === "string" && sanitized !== "" && sanitized !== "-") {
      const parsed = parseBigIntFromString(sanitized)
      if (parsed !== null) sanitized = clampBehavior === "blur" ? clampBigInt(parsed, min, max) : parsed
    }
  } else if (typeof sanitized === "number") {
    if (clampBehavior === "blur") {
      sanitized = clamp(
        sanitized,
        typeof options.min === "number" ? options.min : undefined,
        typeof options.max === "number" ? options.max : undefined
      )
    }
  } else if (typeof sanitized === "string") {
    sanitized = sanitizeInputOnBlur(sanitized, {
      min: typeof options.min === "number" ? options.min : undefined,
      max: typeof options.max === "number" ? options.max : undefined,
      trim: options.trimLeadingZeroesOnBlur !== false && decimalPlaces(sanitized) < 15,
      clamp: clampBehavior === "blur"
    })
  }
  return sanitized !== value ? sanitized : first
}

/** Mantine's `normalizePastedValue`: a pasted number with its separators made the field's. */
export const normalizePastedValue = (value: string, options: {
  readonly decimalSeparator: string
  readonly thousandSeparator: string | undefined
  readonly allowedDecimalSeparators: ReadonlyArray<string>
  readonly thousandsGroupStyle?: ThousandsGroupStyle | undefined
}): string => {
  const candidates = new Set([...options.allowedDecimalSeparators, options.decimalSeparator].filter((s) => s.length === 1))
  const chars = value.split("")
  const occurrences = chars.reduce<Array<number>>((acc, char, index) => {
    if (candidates.has(char)) acc.push(index)
    return acc
  }, [])
  if (occurrences.length === 0) return value
  const lastIndex = occurrences[occurrences.length - 1]!
  const lastChar = chars[lastIndex]
  const lastCharCount = occurrences.filter((index) => chars[index] === lastChar).length
  const groupSize = options.thousandsGroupStyle === "wan" ? 4 : 3
  const trailingDigits = (from: number) => {
    let count = 0
    while (from + count < value.length && /\d/.test(value[from + count]!)) count += 1
    return count
  }
  let decimalIndex = -1
  if (lastCharCount === 1) {
    if (lastChar === options.decimalSeparator) decimalIndex = lastIndex
    else if (lastChar === options.thousandSeparator) decimalIndex = trailingDigits(lastIndex + 1) === groupSize ? -1 : lastIndex
    else decimalIndex = lastIndex
  }
  return chars.map((char, index) => {
    if (index === decimalIndex) return options.decimalSeparator
    if (candidates.has(char) && char !== options.thousandSeparator) return ""
    return char
  }).join("")
}

/** Mantine's `getCaretPositionAfterPaste`. */
const caretAfterPaste = (rawValue: string, rawCaret: number, formattedValue: string, decimalSeparator: string) => {
  const significant = (char: string | undefined) => /\d/.test(char ?? "") || char === decimalSeparator
  let remaining = 0
  for (let i = 0; i < rawCaret && i < rawValue.length; i += 1) if (significant(rawValue[i])) remaining += 1
  if (remaining === 0) return Math.min(rawCaret, formattedValue.length)
  for (let i = 0; i < formattedValue.length; i += 1) {
    if (significant(formattedValue[i])) {
      remaining -= 1
      if (remaining === 0) return i + 1
    }
  }
  return formattedValue.length
}

// ---------------------------------------------------------------------------
// The field's mount
// ---------------------------------------------------------------------------

const FormatArgs = {
  formattedValue: Schema.String,
  prefix: Schema.String,
  suffix: Schema.String,
  thousandSeparator: Schema.optional(Schema.String),
  thousandsGroupStyle: Schema.optional(Schema.Literals(["thousand", "lakh", "wan", "none"])),
  decimalSeparator: Schema.String,
  allowedDecimalSeparators: Schema.Array(Schema.String),
  decimalScale: Schema.optional(Schema.Number),
  fixedDecimalScale: Schema.Boolean,
  allowNegative: Schema.Boolean,
  selectAllOnFocus: Schema.Boolean,
  stepHoldDelay: Schema.optional(Schema.Number),
  /** A number, or a function of the steps so far. */
  stepHoldInterval: Schema.optional(Schema.Any)
}

/** What the field's mount reports: a held control's repeated step, or a normalized paste. */
export type NumberInputMountResult =
  | { readonly _tag: "Stepped"; readonly direction: "up" | "down" }
  | { readonly _tag: "Pasted"; readonly text: string }

/**
 * The DOM side of a NumberInput: caret handling as react-number-format's,
 * paste normalization, `selectAllOnFocus`, and the controls' focus and
 * hold-to-repeat, as Mantine's handlers.
 */
export const TrackNumberInput = Mount.makeStream(
  "TrackNumberInput",
  { args: FormatArgs },
  (node: HTMLInputElement, args, changes) =>
    Stream.callback<NumberInputMountResult>((queue) =>
      Effect.gen(function*() {
        let current = args
        const view = node.ownerDocument.defaultView
        const timers = new Set<ReturnType<typeof setTimeout>>()
        const later = (f: () => void, ms = 0) => {
          const id = setTimeout(() => {
            timers.delete(id)
            f()
          }, ms)
          timers.add(id)
          return id
        }
        const format = () => current as NumericFormatOptions & typeof current
        const setCaret = (pos: number, expected: string) => {
          if (node.selectionStart === 0 && node.selectionEnd === node.value.length && node.value.length > 0) return
          const apply = () => {
            if (node.value === expected && node.ownerDocument.activeElement === node) node.setSelectionRange(pos, pos)
          }
          apply()
          later(apply)
        }
        const boundaryCaret = (value: string, pos: number, direction?: "left" | "right") =>
          getCaretPosInBoundary(value, pos, getCaretBoundary(value, format()), direction)
        const isValidInputCharacter = (char: string | undefined) =>
          char === current.decimalSeparator || charIsNumber(char)

        const onKeyDownCapture = (event: KeyboardEvent) => {
          // Mantine's handleKeyDownCapture: Backspace at the start keeps the caret there.
          if (event.key === "Backspace" && node.selectionStart === 0 && node.selectionStart === node.selectionEnd) {
            event.preventDefault()
            later(() => node.setSelectionRange(0, 0))
          }
        }
        const onKeyDown = (event: KeyboardEvent) => {
          if (event.defaultPrevented) return
          const { key } = event
          const start = node.selectionStart ?? 0
          const end = node.selectionEnd ?? 0
          const value = node.value
          const prefix = current.prefix
          // NumericFormat's key handler.
          if ((key === "Backspace" || key === "Delete") && end < prefix.length && value !== "-") {
            event.preventDefault()
            return
          }
          if (start === end) {
            if (key === "Backspace" && value[0] === "-" && start === prefix.length + 1 && current.allowNegative) {
              node.setSelectionRange(1, 1)
            }
            if (current.decimalScale && current.fixedDecimalScale) {
              if (key === "Backspace" && value[start - 1] === current.decimalSeparator) {
                node.setSelectionRange(start - 1, start - 1)
                event.preventDefault()
              } else if (key === "Delete" && value[start] === current.decimalSeparator) {
                event.preventDefault()
              }
            }
            if (current.allowedDecimalSeparators.includes(key) && value[start] === current.decimalSeparator) {
              node.setSelectionRange(start + 1, start + 1)
            }
            if (key === "Backspace" && value[start - 1] === current.thousandSeparator) {
              node.setSelectionRange(start - 1, start - 1)
            }
            if (key === "Delete" && value[start] === current.thousandSeparator) {
              node.setSelectionRange(start + 1, start + 1)
            }
          }
          if (event.defaultPrevented) return
          // NumberFormatBase's key handler: keep the caret in the editable range.
          const caret = node.selectionStart ?? 0
          let expected: number | undefined
          if (key === "ArrowLeft" || key === "Backspace") expected = Math.max(caret - 1, 0)
          else if (key === "ArrowRight") expected = Math.min(caret + 1, value.length)
          else if (key === "Delete") expected = caret
          const arrow = key === "ArrowLeft" || key === "ArrowRight"
          if (expected === undefined || (caret !== (node.selectionEnd ?? 0) && !arrow)) return
          let next = expected
          if (arrow) {
            next = boundaryCaret(value, expected, key === "ArrowLeft" ? "left" : "right")
            if (next !== expected) event.preventDefault()
          } else if (key === "Delete" && !isValidInputCharacter(value[expected])) {
            next = boundaryCaret(value, expected, "right")
          } else if (key === "Backspace" && !isValidInputCharacter(value[expected])) {
            next = boundaryCaret(value, expected, "left")
          }
          if (next !== expected) setCaret(next, value)
        }
        const onInput = () => {
          // Where react-number-format puts the caret once the edit is formatted.
          const inputValue = node.value
          const caret = Math.max(node.selectionStart ?? 0, node.selectionEnd ?? 0)
          const meta: ChangeMeta = {
            ...findChangeRange(current.formattedValue, inputValue),
            lastValue: current.formattedValue
          }
          const numAsString = removeNumericFormat(inputValue, meta, format())
          const formatted = numericFormatter(numAsString, format())
          later(() => {
            const shown = node.value
            const target = shown === formatted ? formatted : shown
            setCaret(getCaretPosition(target, current.formattedValue, inputValue, caret, format()), target)
          })
        }
        const onMouseUp = () => {
          const correct = () => {
            const start = node.selectionStart ?? 0
            if (start === node.selectionEnd) {
              const pos = boundaryCaret(node.value, start)
              if (pos !== start) setCaret(pos, node.value)
            }
          }
          correct()
          view?.requestAnimationFrame(correct)
        }
        const onFocus = () => {
          later(() => {
            const start = node.selectionStart ?? 0
            const pos = boundaryCaret(node.value, start)
            if (pos !== start && !(start === 0 && node.selectionEnd === node.value.length)) setCaret(pos, node.value)
          })
          if (current.selectAllOnFocus) later(() => node.select())
        }
        const onPaste = (event: ClipboardEvent) => {
          const text = event.clipboardData?.getData("text") ?? ""
          const modified = normalizePastedValue(text, {
            decimalSeparator: current.decimalSeparator,
            thousandSeparator: current.thousandSeparator,
            allowedDecimalSeparators: current.allowedDecimalSeparators,
            thousandsGroupStyle: current.thousandsGroupStyle
          })
          if (modified === text) return
          event.preventDefault()
          const start = node.selectionStart ?? 0
          const end = node.selectionEnd ?? 0
          const pasted = node.value.substring(0, start) + modified + node.value.substring(end)
          Queue.offerUnsafe(queue, { _tag: "Pasted", text: pasted })
          later(() => {
            const pos = caretAfterPaste(pasted, start + modified.length, node.value, current.decimalSeparator)
            node.setSelectionRange(pos, pos)
          })
        }

        // The controls, in the same wrapper: focus the field, and repeat while held.
        const wrapper = node.parentElement
        let hold: ReturnType<typeof setTimeout> | undefined
        let stepCount = 0
        const stopHold = () => {
          if (hold !== undefined) clearTimeout(hold)
          timers.delete(hold!)
          hold = undefined
          stepCount = 0
        }
        const loop = (direction: "up" | "down") => {
          Queue.offerUnsafe(queue, { _tag: "Stepped", direction })
          stepCount += 1
          const interval = current.stepHoldInterval
          const ms = typeof interval === "function" ? interval(stepCount) : interval
          hold = later(() => loop(direction), typeof ms === "number" ? ms : 0)
        }
        const onPointerDown = (event: PointerEvent) => {
          const control = (event.target as Element | null)?.closest?.("[data-direction]")
          if (!control || !wrapper?.contains(control) || (control as HTMLButtonElement).disabled) return
          node.focus()
          stopHold()
          stepCount = 1
          const direction = control.getAttribute("data-direction") === "up" ? "up" : "down"
          if (current.stepHoldDelay !== undefined && current.stepHoldInterval !== undefined) {
            hold = later(() => loop(direction), current.stepHoldDelay)
          }
          const release = () => {
            stopHold()
            control.removeEventListener("pointerup", release)
            control.removeEventListener("pointerleave", release)
          }
          control.addEventListener("pointerup", release)
          control.addEventListener("pointerleave", release)
        }

        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("keydown", onKeyDownCapture, { capture: true })
            node.addEventListener("keydown", onKeyDown)
            node.addEventListener("input", onInput)
            node.addEventListener("mouseup", onMouseUp)
            node.addEventListener("focus", onFocus)
            node.addEventListener("paste", onPaste)
            wrapper?.addEventListener("pointerdown", onPointerDown)
          }),
          () =>
            Effect.sync(() => {
              node.removeEventListener("keydown", onKeyDownCapture, { capture: true })
              node.removeEventListener("keydown", onKeyDown)
              node.removeEventListener("input", onInput)
              node.removeEventListener("mouseup", onMouseUp)
              node.removeEventListener("focus", onFocus)
              node.removeEventListener("paste", onPaste)
              wrapper?.removeEventListener("pointerdown", onPointerDown)
              for (const id of timers) clearTimeout(id)
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// The component
// ---------------------------------------------------------------------------

const definedOnly = <A extends object>(record: A): A =>
  Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined)) as A

const CHEVRON_PATH =
  "M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z"

/** Mantine's `NumberInputChevron`. */
export const NumberInputChevron = <Msg>(h: Html.H<Msg>, direction: "up" | "down") =>
  h.svg
    .style({
      width: "var(--ni-chevron-size)",
      height: "var(--ni-chevron-size)",
      transform: direction === "up" ? "rotate(180deg)" : undefined
    })
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .children(h.path.attrs({ d: CHEVRON_PATH, fill: "currentColor", "fill-rule": "evenodd", "clip-rule": "evenodd" }))

export const NumberInput = <Msg>(h: Html.H<Msg>, options: NumberInputOptions<Msg> = {}) => {
  const props = useInputProps("NumberInput", defaults as Partial<NumberInputOptions<Msg>>, options)
  const { theme, disabled, readOnly, min, max, onChange } = props
  const value: NumberInputValue = props.value ?? ""
  const bigint = typeof value === "bigint" || [min, max, props.step, options.startValue].some((v) => typeof v === "bigint")
  const allowNegative = props.allowNegative ?? true
  const size = props.size || "sm"
  const getStyles = createStyles<NumberInputSelector, typeof props>({
    name: "NumberInput",
    classes: NumberInputClasses,
    props,
    varsResolver: numberInputVars
  })
  const format: NumericFormatOptions = {
    prefix: props.prefix,
    suffix: props.suffix,
    thousandSeparator: props.thousandSeparator,
    thousandsGroupStyle: props.thousandsGroupStyle,
    decimalSeparator: props.decimalSeparator,
    allowedDecimalSeparators: props.allowedDecimalSeparators,
    decimalScale: bigint ? 0 : props.allowDecimal !== false ? props.decimalScale : 0,
    fixedDecimalScale: props.fixedDecimalScale,
    allowNegative
  }
  const parseOptions: NumberInputParseOptions = {
    ...format,
    allowLeadingZeros: props.allowLeadingZeros,
    clampBehavior: props.clampBehavior,
    min,
    max,
    isAllowed: props.isAllowed,
    bigint
  }
  const shown = formatNumberInputValue(value, format)
  const stepOptions: NumberStepOptions = {
    step: props.step,
    min,
    max,
    startValue: props.startValue,
    allowNegative,
    bigint
  }
  const interactive = !disabled && onChange !== undefined
  // NumericFormat reports an edit only when the formatted text changes: a
  // refused character (a letter, a second separator, a digit past
  // `decimalScale`) sends nothing and the field shows its value again.
  const sendEdit = (edit: NumberInputEdit | undefined, source: NumberInputChangeDetails["source"]) =>
    edit === undefined || onChange === undefined || edit.formattedValue === shown.formattedValue
      ? undefined
      : onChange(edit.value, {
        formattedValue: edit.formattedValue,
        value: edit.numAsString,
        floatValue: edit.floatValue,
        source
      })
  const sendStep = (direction: "up" | "down") => {
    const next = direction === "up" ? incrementNumber(value, stepOptions) : decrementNumber(value, stepOptions)
    if (next === undefined || onChange === undefined) return undefined
    const parsed = parseFloat(next.formattedValue)
    return onChange(next.value, {
      formattedValue: next.formattedValue,
      value: next.formattedValue,
      floatValue: bigint ? (Number.isSafeInteger(Number(next.value)) ? Number(next.value) : undefined) : parsed,
      source: direction === "up" ? "increment" : "decrement",
      reached: next.reached
    })
  }

  const atMax = (typeof value === "number" && typeof max === "number" && value >= max) ||
    (typeof value === "bigint" && toBigInt(max) !== undefined && value >= toBigInt(max)!)
  const atMin = (typeof value === "number" && typeof min === "number" && value <= min) ||
    (typeof value === "bigint" && toBigInt(min) !== undefined && value <= toBigInt(min)!)
  const control = (direction: "up" | "down") => {
    const isDisabled = disabled === true || (direction === "up" ? atMax : atMin)
    const button = applyBox(
      h.button,
      inlineUnstyledButtonStyles(theme, props.unstyled, getStyles("control")),
      {
        mod: { direction },
        attrs: { type: "button", tabindex: "-1", "aria-hidden": "true", disabled: isDisabled ? "" : undefined }
      }
    ).children(NumberInputChevron(h, direction))
    if (!interactive || isDisabled) return button
    // Mantine steps on pointerdown and cancels mousedown so the field keeps its focus.
    return button
      .on("mousedown", () => undefined, { preventDefault: "always" })
      .on("pointerdown", () => sendStep(direction), { preventDefault: true })
  }
  const controls = applyBox(h.div, getStyles("controls")).children(control("up"), control("down"))

  // The field gains its handlers and mount step by step.
  let field: any = h.input.value(shown.formattedValue)
  if (interactive) {
    field = field
      .on("input", ({ value: text }: { readonly value: string }) => sendEdit(parseNumberInput(text, shown.formattedValue, parseOptions), "event"))
      .on("keydown", ({ key }: { readonly key: string }) => {
        if (readOnly || props.withKeyboardEvents === false) return undefined
        if (key === "ArrowUp") return sendStep("up")
        if (key === "ArrowDown") return sendStep("down")
        return undefined
      }, { preventDefault: true })
      .on("blur", () => {
        const next = blurNumberInput(value, shown.numAsString, {
          ...parseOptions,
          trimLeadingZeroesOnBlur: props.trimLeadingZeroesOnBlur
        })
        if (next === value || onChange === undefined) return props.onBlur
        const after = formatNumberInputValue(next, format)
        const floatValue = parseFloat(after.numAsString)
        return onChange(next, {
          formattedValue: after.formattedValue,
          value: after.numAsString,
          floatValue: Number.isNaN(floatValue) ? undefined : floatValue,
          source: "blur"
        })
      })
      .onMount(
        TrackNumberInput(definedOnly({
          formattedValue: shown.formattedValue,
          prefix: format.prefix ?? "",
          suffix: format.suffix ?? "",
          thousandSeparator: format.thousandSeparator === true
            ? ","
            : typeof format.thousandSeparator === "string"
            ? format.thousandSeparator
            : undefined,
          thousandsGroupStyle: format.thousandsGroupStyle,
          decimalSeparator: format.decimalSeparator ?? ".",
          allowedDecimalSeparators: [...(format.allowedDecimalSeparators ?? [".", ","])],
          decimalScale: format.decimalScale,
          fixedDecimalScale: format.fixedDecimalScale === true,
          allowNegative,
          selectAllOnFocus: props.selectAllOnFocus === true,
          stepHoldDelay: props.stepHoldDelay,
          stepHoldInterval: props.stepHoldInterval
        }) as any).pipe(
          Mount.map((result: NumberInputMountResult) =>
            result._tag === "Stepped"
              ? sendStep(result.direction)
              : sendEdit(parseNumberInput(result.text, shown.formattedValue, parseOptions), "paste")
          )
        ) as any
      )
    if (props.onFocus !== undefined) field = field.on("focus", props.onFocus)
  }

  const showControls = !(props.hideControls || readOnly ||
    !(bigint ? canStepBigInt(value, allowNegative) : canStep(value)))
  return renderInputBase(h, field, {
    ...props,
    value: undefined,
    onChange: undefined,
    size,
    // The wrapper takes NumberInput's root class before its own, as Mantine's `cx(classes.root, className)`.
    className: cx(NumberInputClasses.root, props.className),
    rightSection: showControls ? (present(props.rightSection) ? props.rightSection : controls) : props.rightSection,
    rightSectionPointerEvents: props.rightSectionPointerEvents ?? (disabled ? "none" : undefined),
    rightSectionWidth: props.rightSectionWidth ?? `var(--ni-right-section-width-${size})`
  } as any, {
    staticSelector: "NumberInput",
    fieldAttrs: {
      ...textFieldAttrs({ ...props, value: undefined }),
      inputmode: props.inputMode ?? (bigint ? "numeric" : "decimal"),
      type: "text"
    }
  }).root
}
