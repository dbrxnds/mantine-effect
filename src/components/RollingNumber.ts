/**
 * RollingNumber — Mantine `RollingNumber` on Effect UI.
 *
 * Upstream: `@mantine/core/components/RollingNumber` (with `DigitColumn`,
 * `getDigitParts`, `getRenderSlots` and `buildValue`). Same DOM
 * (`root > copyValue, (digit > digitColumn > span×12 | char)…`), classes,
 * data attributes (`data-tabular-numbers`, `data-empty`, `data-direction`),
 * ARIA (`role="img"`, or `"status"` with `withLiveRegion`, and the value as
 * `aria-label`) and CSS variables (`--rn-duration`, `--rn-timing-function`,
 * and each column's `--rn-roll-from`/`--rn-roll-to`).
 *
 * Mantine keeps the previous value in a ref and rolls each digit column from
 * its previous digit with a CSS animation, restarted by remounting the column
 * (`key={digit}`). Here the previous value is interaction state of a headless
 * component, `RollingNumberState`: its Model holds the value it last saw, a
 * Subscription keyed on `value` reports each change, and the column is keyed
 * by its digit with the builder's `.key(...)`, so a new digit mounts a new
 * column and its animation runs. Server HTML and the first render show the
 * value with no previous one, as Mantine's.
 *
 *   RollingNumber(h, { value: model.count, thousandSeparator: true, prefix: "$" })
 *
 * The roll needs that state, so it runs when the RollingNumber has a `key`:
 * the view function then mounts a `RollingNumberState` child under it (Effect
 * UI identifies a stateful child by key, and a repeated view function can't
 * invent one). Without a `key` it renders the settled value, as Mantine's
 * server render and any render after the roll show it.
 *
 * Declared divergences:
 * - Identity is explicit (rule 5): without `key`, digits don't roll.
 * - With a `key`, Mantine resets its previous value on every render, so
 *   after an unrelated re-render the empty slots of a shrunk value leave the
 *   DOM; here they stay, collapsed by Mantine's CSS (`width: 0; opacity: 0`),
 *   until the value changes: the previous value is the state's (rule 1), and
 *   nothing on screen differs.
 */
import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { RollingNumberClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"

export type RollingNumberSelector = "root" | "copyValue" | "digit" | "digitColumn" | "char"

export interface RollingNumberOptions extends BoxProps, StylesApiProps<RollingNumberSelector>, ThemeProps {
  /** Animates the digits: mounts the `RollingNumberState` child under this key. Without one, no roll. */
  readonly key?: string | undefined
  readonly value: number
  /** Added before the value. */
  readonly prefix?: string | undefined
  /** Added after the value. */
  readonly suffix?: string | undefined
  /** `"."` by default. */
  readonly decimalSeparator?: string | undefined
  /** A separator between thousands; `true` for `","`. */
  readonly thousandSeparator?: string | boolean | undefined
  /** Number of decimal places. */
  readonly decimalScale?: number | undefined
  /** Pads the decimals with zeros to `decimalScale`. */
  readonly fixedDecimalScale?: boolean | undefined
  /** In ms, 600 by default. */
  readonly animationDuration?: number | undefined
  /** `ease` by default. */
  readonly timingFunction?: string | undefined
  /** Tabular (monospace) digits, `true` by default. */
  readonly tabularNumbers?: boolean | undefined
  /** `role="status"`, so screen readers announce each value; `role="img"` otherwise. */
  readonly withLiveRegion?: boolean | undefined
  readonly id?: string | undefined
}

// ---------------------------------------------------------------------------
// Mantine's helpers
// ---------------------------------------------------------------------------

export interface DigitParts {
  readonly negative: boolean
  readonly intDigits: ReadonlyArray<string>
  readonly fracDigits: ReadonlyArray<string>
  readonly hasDecimal: boolean
}

const PLAIN_FORMAT = new Intl.NumberFormat("en-US", { useGrouping: false, maximumFractionDigits: 20 })

const toPlainString = (num: number, decimalScale: number | undefined): string => {
  if (!Number.isFinite(num)) return "0"
  if (decimalScale !== undefined) {
    return new Intl.NumberFormat("en-US", {
      useGrouping: false,
      minimumFractionDigits: decimalScale,
      maximumFractionDigits: decimalScale
    }).format(num)
  }
  const str = String(num)
  if (!str.includes("e") && !str.includes("E")) return str
  return PLAIN_FORMAT.format(num)
}

/** Mantine's `getDigitParts`. */
export const getDigitParts = ({ value, decimalScale, fixedDecimalScale }: {
  readonly value: number
  readonly decimalScale?: number | undefined
  readonly fixedDecimalScale?: boolean | undefined
}): DigitParts => {
  let str = toPlainString(Math.abs(value), decimalScale)
  if (!fixedDecimalScale && decimalScale !== undefined) {
    const parts = str.split(".")
    if (parts[1]) {
      const trimmed = parts[1].replace(/0+$/, "")
      str = trimmed ? `${parts[0]}.${trimmed}` : parts[0]!
    }
  }
  const dotIdx = str.indexOf(".")
  const intStr = dotIdx >= 0 ? str.slice(0, dotIdx) : str
  const fracStr = dotIdx >= 0 ? str.slice(dotIdx + 1) : ""
  const roundedToZero = !/[1-9]/.test(str)
  return {
    negative: value < 0 && !roundedToZero,
    intDigits: intStr.split(""),
    fracDigits: fracStr ? fracStr.split("") : [],
    hasDecimal: dotIdx >= 0
  }
}

export type RenderSlot =
  | {
    readonly type: "digit"
    readonly key: string
    readonly digit: string
    readonly previousDigit: string | null
    readonly empty: boolean
  }
  | { readonly type: "char"; readonly key: string; readonly char: string; readonly empty: boolean }

const separatorOf = (thousandSeparator: string | boolean | undefined): string | null =>
  thousandSeparator ? (typeof thousandSeparator === "string" ? thousandSeparator : ",") : null

/** Mantine's `getRenderSlots`. */
export const getRenderSlots = ({ current, previous, prefix, suffix, decimalSeparator = ".", thousandSeparator }: {
  readonly current: DigitParts
  readonly previous: DigitParts
  readonly prefix?: string | undefined
  readonly suffix?: string | undefined
  readonly decimalSeparator?: string | undefined
  readonly thousandSeparator?: string | boolean | undefined
}): ReadonlyArray<RenderSlot> => {
  const maxIntLen = Math.max(current.intDigits.length, previous.intDigits.length)
  const maxFracLen = Math.max(current.fracDigits.length, previous.fracDigits.length)
  const padLeft = (arr: ReadonlyArray<string>) => [...Array(maxIntLen - arr.length).fill(null), ...arr]
  const padRight = (arr: ReadonlyArray<string>) => [...arr, ...Array(maxFracLen - arr.length).fill(null)]
  const currInt: Array<string | null> = padLeft(current.intDigits)
  const prevInt: Array<string | null> = padLeft(previous.intDigits)
  const currFrac: Array<string | null> = padRight(current.fracDigits)
  const prevFrac: Array<string | null> = padRight(previous.fracDigits)
  const sep = separatorOf(thousandSeparator)
  const slots: Array<RenderSlot> = []
  if (prefix) {
    for (let i = 0; i < prefix.length; i++) slots.push({ type: "char", key: `prefix-${i}`, char: prefix[i]!, empty: false })
  }
  if (current.negative || previous.negative) {
    slots.push({ type: "char", key: "sign", char: "-", empty: !current.negative })
  }
  for (let i = 0; i < maxIntLen; i++) {
    const posFromRight = maxIntLen - 1 - i
    const currDigit = currInt[i] ?? null
    const isEmpty = currDigit === null
    slots.push({
      type: "digit",
      key: `int-${posFromRight}`,
      digit: currDigit ?? "0",
      previousDigit: prevInt[i] ?? null,
      empty: isEmpty
    })
    if (sep && posFromRight > 0 && posFromRight % 3 === 0) {
      slots.push({ type: "char", key: `sep-${posFromRight}`, char: sep, empty: isEmpty })
    }
  }
  if (current.hasDecimal || previous.hasDecimal) {
    slots.push({ type: "char", key: "dec", char: decimalSeparator, empty: !current.hasDecimal })
  }
  for (let i = 0; i < maxFracLen; i++) {
    const currDigit = currFrac[i] ?? null
    slots.push({
      type: "digit",
      key: `frac-${i}`,
      digit: currDigit ?? "0",
      previousDigit: prevFrac[i] ?? null,
      empty: currDigit === null
    })
  }
  if (suffix) {
    for (let i = 0; i < suffix.length; i++) slots.push({ type: "char", key: `suffix-${i}`, char: suffix[i]!, empty: false })
  }
  return slots
}

/** Mantine's `buildValue`: the formatted value, the root's `aria-label`. */
export const buildValue = ({
  value,
  prefix,
  suffix,
  decimalSeparator = ".",
  thousandSeparator,
  decimalScale,
  fixedDecimalScale
}: {
  readonly value: number
  readonly prefix?: string | undefined
  readonly suffix?: string | undefined
  readonly decimalSeparator?: string | undefined
  readonly thousandSeparator?: string | boolean | undefined
  readonly decimalScale?: number | undefined
  readonly fixedDecimalScale?: boolean | undefined
}): string => {
  const parts = getDigitParts({ value, decimalScale, fixedDecimalScale })
  let intStr = parts.intDigits.join("")
  if (thousandSeparator) {
    const sep = typeof thousandSeparator === "string" ? thousandSeparator : ","
    intStr = intStr.replace(/\B(?=(\d{3})+(?!\d))/g, sep)
  }
  let result = parts.negative ? `-${intStr}` : intStr
  if (parts.fracDigits.length > 0) result += `${decimalSeparator}${parts.fracDigits.join("")}`
  return `${prefix || ""}${result}${suffix || ""}`
}

// ---------------------------------------------------------------------------
// The previous value: a headless component
// ---------------------------------------------------------------------------

export const RollingNumberStateProps = Schema.Struct({ value: Schema.Number })
export type RollingNumberStateProps = typeof RollingNumberStateProps.Type

/** The value last seen (`current`) and the one before it (`previous`). */
export const RollingNumberStateModel = Schema.Struct({ previous: Schema.Number, current: Schema.Number })
export type RollingNumberStateModel = typeof RollingNumberStateModel.Type

export const RollingNumberStateMessage = UiSchema.TaggedEnum({
  ChangedValue: { value: Schema.Number }
})
export type RollingNumberStateMessage = typeof RollingNumberStateMessage.Type

/**
 * Remembers the value a RollingNumber showed before the current one, as
 * Mantine's `previousValueRef`. Its parts are `{ value, previous }`.
 */
export const RollingNumberState = Html.component({
  name: "RollingNumberState",
  props: RollingNumberStateProps,
  model: RollingNumberStateModel,
  message: RollingNumberStateMessage,
  restore: false
}).make({
  init: ({ props }) => ({ previous: props.value, current: props.value }),
  update: ($, message) =>
    RollingNumberStateMessage.match(message, {
      ChangedValue: ({ value }) =>
        value === $.model.current ? $.model : $.evolve({ previous: $.model.current, current: value })
    }),
  subscriptions: ({ props }) => [
    Subscription.make(
      "value",
      props.value,
      (value: number) => Stream.make(RollingNumberStateMessage.ChangedValue({ value }))
    )
  ],
  // Until the Subscription reports a new value, the one before it is the
  // value last seen.
  parts: (p, model) => ({
    value: p.props.value,
    previous: p.props.value === model.current ? model.previous : model.current
  })
})

// ---------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------

const STRIP_CELLS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "1"]

/** Mantine's `DigitColumn`. */
const DigitColumn = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<RollingNumberSelector>,
  { digit, previousDigit, empty, valueDirection, slotKey }: {
    readonly digit: string
    readonly previousDigit: string | null
    readonly empty: boolean
    readonly valueDirection: "up" | "down"
    readonly slotKey: string
  }
) => {
  const digitIndex = parseInt(digit, 10)
  const previousDigitIndex = previousDigit !== null ? parseInt(previousDigit, 10) : digitIndex
  const animateToIndex =
    valueDirection === "up" && previousDigit !== null && digitIndex < previousDigitIndex && digitIndex <= 1
      ? digitIndex + 10
      : digitIndex
  const direction = digitIndex >= previousDigitIndex ? "up" : "down"
  return styled(h.span, getStyles, "digit", { mod: { empty } })
    .key(slotKey)
    .attr("aria-hidden", "true")
    .children(
      // Keyed by its digit: a new digit mounts a new column, which restarts its animation.
      styled(h.span, getStyles, "digitColumn", {
        style: {
          top: `${-digitIndex}em`,
          "--rn-roll-from": `translateY(${digitIndex - previousDigitIndex}em)`,
          "--rn-roll-to": `translateY(${digitIndex - animateToIndex}em)`
        },
        mod: { direction }
      })
        .key(digit)
        .children(STRIP_CELLS.map((d, i) => h.span.key(String(i)).children(d)))
    )
}

const defaultProps: Partial<RollingNumberOptions> = {
  animationDuration: 600,
  timingFunction: "ease",
  decimalSeparator: ".",
  tabularNumbers: true
}

export const rollingNumberVars = (_: unknown, { animationDuration, timingFunction }: RollingNumberOptions) => ({
  root: {
    "--rn-duration": `${animationDuration}ms`,
    "--rn-timing-function": timingFunction
  }
})

/** The root, drawn for a value and the one before it. */
const RollingNumberView = <Msg>(
  h: Html.H<Msg>,
  props: RollingNumberOptions & { readonly theme: NonNullable<ThemeProps["theme"]> },
  previousValue: number
) => {
  const { value, prefix, suffix, decimalSeparator, thousandSeparator, decimalScale, fixedDecimalScale } = props
  const getStyles = createStyles<RollingNumberSelector, typeof props>({
    name: "RollingNumber",
    classes: RollingNumberClasses,
    props,
    varsResolver: rollingNumberVars
  })
  const valueDirection = value >= previousValue ? "up" : "down"
  const slots = getRenderSlots({
    current: getDigitParts({ value, decimalScale, fixedDecimalScale }),
    previous: getDigitParts({ value: previousValue, decimalScale, fixedDecimalScale }),
    prefix,
    suffix,
    decimalSeparator,
    thousandSeparator
  })
  const accessibleValue = buildValue({
    value,
    prefix,
    suffix,
    decimalSeparator,
    thousandSeparator,
    decimalScale,
    fixedDecimalScale
  })
  return applyBox(h.div, getStyles("root"), {
    mod: [{ "tabular-numbers": props.tabularNumbers }, props.mod],
    box: props,
    theme: props.theme,
    attrs: { role: props.withLiveRegion ? "status" : "img", "aria-label": accessibleValue, id: props.id }
  }).children(
    styled(h.span, getStyles, "copyValue").attr("aria-hidden", "true").children(accessibleValue),
    slots.map((slot) =>
      slot.type === "digit"
        ? DigitColumn(h, getStyles, {
          digit: slot.digit,
          previousDigit: slot.previousDigit,
          empty: slot.empty,
          valueDirection,
          slotKey: slot.key
        })
        : styled(h.span, getStyles, "char", { mod: { empty: slot.empty } })
          .key(slot.key)
          .attr("aria-hidden", "true")
          .children(slot.char)
    )
  )
}

export const RollingNumber = <Msg>(h: Html.H<Msg>, options: RollingNumberOptions) => {
  const props = useProps("RollingNumber", defaultProps, options)
  if (props.key === undefined) return RollingNumberView(h, props, props.value)
  return RollingNumberState(h, {
    key: props.key,
    props: { value: props.value },
    view: (rollingNumber) => RollingNumberView(h, props, rollingNumber.previous)
  })
}
