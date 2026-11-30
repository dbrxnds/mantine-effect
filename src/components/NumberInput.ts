/**
 * NumberInput — Mantine `NumberInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/NumberInput`: `InputBase` with a text
 * `<input inputmode="decimal">` (react-number-format's `NumericFormat`) and
 * up/down controls in the right section. Same DOM, classes, ids, ARIA wiring
 * and CSS variables (see `Input.ts`).
 *
 * The value is controlled: `value` (a number, or the string being typed,
 * `""` when empty) comes in, and `onChange` gets what Mantine's `onChange`
 * gets: a number once the text is a complete number, else the text (`"1."`,
 * `"-"`, `"0.10"`). ArrowUp/ArrowDown and the controls step by `step`,
 * within `min`/`max`, with Mantine's precision rules; leaving the field
 * clamps (`clampBehavior: "blur"`), and `"strict"` refuses out-of-range text.
 *
 *   NumberInput(h, { label: "Age", value: model.age, min: 0, onChange: (age) => Msg.UpdatedAge({ age }) })
 *
 * Declared divergences: no formatting from react-number-format
 * (`thousandSeparator`, `prefix`/`suffix`, `fixedDecimalScale`,
 * `decimalSeparator` other than `.`); typed text is filtered to digits, one
 * `.` and a leading `-` (by `allowDecimal`/`allowNegative`/`decimalScale`)
 * instead of the library's caret-aware masking; no step repeat while a
 * control is held (`stepHoldDelay`/`stepHoldInterval`); no caret restore
 * after a step, no `handlersRef`, no paste separator rewriting, no
 * `onValueChange`; on blur, a clamp that changes the value sends `onChange`
 * instead of `onBlur` (one handler sends one message). Those of `Input.ts` too.
 */
import type { Html } from "@effect/ui/html"
import { NumberInputClasses } from "../core/classes.ts"
import { applyBox, createStyles, cx, useProps } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSize } from "../core/units.ts"
import { inlineUnstyledButtonStyles } from "./InlineInput.ts"
import { type InputBaseOptions, type InputBaseSelector, present, renderInputBase, textFieldAttrs } from "./Input.ts"

export type NumberInputSelector = InputBaseSelector | "controls" | "control"
export type NumberInputValue = number | string

export interface NumberInputOptions<Msg>
  extends
    Omit<
      InputBaseOptions<Msg>,
      "component" | "type" | "value" | "onChange" | "classNames" | "styles" | "attributes" | "vars"
    >
{
  readonly classNames?: Partial<Record<NumberInputSelector, string>> | undefined
  readonly styles?: Partial<Record<NumberInputSelector, Html.Style>> | undefined
  readonly attributes?: Partial<Record<NumberInputSelector, Readonly<Record<string, string | undefined>>>> | undefined
  readonly vars?: ((theme: MantineTheme, props: any) => Partial<Record<NumberInputSelector, any>>) | undefined
  readonly value?: NumberInputValue | undefined
  /** Gets a number once the text is a complete number, else the text. */
  readonly onChange?: ((value: NumberInputValue) => Msg | undefined) | undefined
  readonly min?: number | undefined
  readonly max?: number | undefined
  /** Default `1`. */
  readonly step?: number | undefined
  /** The value the first step starts from when the field is empty. Default `0`. */
  readonly startValue?: number | undefined
  /** Default `"blur"`. */
  readonly clampBehavior?: "strict" | "blur" | "none" | undefined
  /** Default `true`. */
  readonly allowDecimal?: boolean | undefined
  /** Default `true`. */
  readonly allowNegative?: boolean | undefined
  /** Digits kept after the decimal point. */
  readonly decimalScale?: number | undefined
  /** Default `true`. */
  readonly allowLeadingZeros?: boolean | undefined
  /** Default `true`. */
  readonly trimLeadingZeroesOnBlur?: boolean | undefined
  /** ArrowUp/ArrowDown step the value. Default `true`. */
  readonly withKeyboardEvents?: boolean | undefined
  readonly hideControls?: boolean | undefined
}

const defaults: Partial<NumberInputOptions<unknown>> = {
  step: 1,
  clampBehavior: "blur",
  allowDecimal: true,
  allowNegative: true,
  withKeyboardEvents: true,
  allowLeadingZeros: true,
  trimLeadingZeroesOnBlur: true,
  startValue: 0
}

export const numberInputVars = (_: MantineTheme, { size }: { readonly size?: unknown }) => ({
  controls: { "--ni-chevron-size": getSize(size, "ni-chevron-size") }
})

const leadingDecimalZeroPattern = /^(0\.0*|-0(\.0*)?)$/
const leadingZerosPattern = /^-?0\d+(\.\d+)?\.?$/
const trailingZerosPattern = /\.\d*0$/
const trailingDecimalSeparatorPattern = /^-?\d+\.$/

const isNumberString = (value: unknown): boolean =>
  typeof value === "string" && value !== "" && !Number.isNaN(Number(value))

const canIncrement = (value: NumberInputValue): boolean =>
  typeof value === "number"
    ? value < Number.MAX_SAFE_INTEGER
    : value === "" || (isNumberString(value) && Number(value) < Number.MAX_SAFE_INTEGER)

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

/** Mantine's increment: the next value up from `value`, or `undefined` when it can't step. */
export const incrementNumber = (
  value: NumberInputValue,
  options: { readonly step: number; readonly min?: number | undefined; readonly max?: number | undefined; readonly startValue: number }
): number | undefined => {
  if (!canIncrement(value)) return undefined
  const precision = Math.max(decimalPlaces(value), decimalPlaces(options.step))
  const factor = 10 ** precision
  let next: number
  if (!isNumberString(value) && (typeof value !== "number" || Number.isNaN(value))) {
    next = clamp(options.startValue, options.min, options.max)
  } else {
    const incremented = (Math.round(Number(value) * factor) + Math.round(options.step * factor)) / factor
    next = options.max !== undefined && incremented > options.max ? options.max : incremented
  }
  return parseFloat(next.toFixed(precision))
}

/** Mantine's decrement. */
export const decrementNumber = (
  value: NumberInputValue,
  options: {
    readonly step: number
    readonly min?: number | undefined
    readonly max?: number | undefined
    readonly startValue: number
    readonly allowNegative: boolean
  }
): number | undefined => {
  if (!canIncrement(value)) return undefined
  const min = options.min !== undefined ? options.min : !options.allowNegative ? 0 : Number.MIN_SAFE_INTEGER
  const precision = Math.max(decimalPlaces(value), decimalPlaces(options.step))
  const factor = 10 ** precision
  let next: number
  if ((!isNumberString(value) && typeof value !== "number") || Number.isNaN(value)) {
    next = clamp(options.startValue, min, options.max)
  } else {
    const decremented = (Math.round(Number(value) * factor) - Math.round(options.step * factor)) / factor
    next = decremented < min ? min : decremented
  }
  return parseFloat(next.toFixed(precision))
}

/**
 * What typing `text` gives: the filtered text as Mantine's `onChange` value
 * (a number when complete), or `undefined` when `clampBehavior: "strict"`
 * refuses it.
 */
export const parseNumberInput = (
  text: string,
  options: {
    readonly allowNegative: boolean
    readonly allowDecimal: boolean
    readonly decimalScale?: number | undefined
    readonly allowLeadingZeros: boolean
    readonly clampBehavior: "strict" | "blur" | "none"
    readonly min?: number | undefined
    readonly max?: number | undefined
  }
): NumberInputValue | undefined => {
  const negative = options.allowNegative && text.trimStart().startsWith("-")
  let digits = text.replace(/,/g, ".").replace(/[^\d.]/g, "")
  const dot = digits.indexOf(".")
  if (dot >= 0) {
    const whole = digits.slice(0, dot)
    let fraction = digits.slice(dot + 1).replace(/\./g, "")
    if (options.decimalScale !== undefined) fraction = fraction.slice(0, options.decimalScale)
    digits = options.allowDecimal && options.decimalScale !== 0 ? `${whole}.${fraction}` : whole
  }
  const value = (negative ? "-" : "") + digits
  const float = value === "" || value === "-" ? undefined : parseFloat(value)
  if (options.clampBehavior === "strict" && !isInRange(float, options.min, options.max)) return undefined
  const valid = float !== undefined && !Number.isNaN(float) && float < Number.MAX_SAFE_INTEGER &&
    value.replace(".", "").length < 14
  return valid &&
      !leadingDecimalZeroPattern.test(value) &&
      !(options.allowLeadingZeros ? leadingZerosPattern.test(value) : false) &&
      !trailingZerosPattern.test(value) &&
      !trailingDecimalSeparatorPattern.test(value)
    ? float
    : value
}

/** Mantine's `clampAndSanitizeInput`. */
const clampAndSanitize = (value: string, min: number | undefined, max: number | undefined): NumberInputValue => {
  const trailing = trailingDecimalSeparatorPattern.test(value)
  const replaced = value.replace(/^0+(?=\d)/, "")
  const parsed = parseFloat(replaced)
  if (Number.isNaN(parsed)) return replaced
  if (parsed > Number.MAX_SAFE_INTEGER) return max !== undefined ? max : replaced
  const clamped = clamp(parsed, min, max)
  return trailing ? `${clamped.toString().replace(/^0+(?=\d)/, "")}.` : clamped
}

const CHEVRON_PATH =
  "M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z"

export const NumberInput = <Msg>(h: Html.H<Msg>, options: NumberInputOptions<Msg> = {}) => {
  const props = useProps("NumberInput", defaults as Partial<NumberInputOptions<Msg>>, options)
  const { theme, disabled, readOnly, min, max, onChange } = props
  const value: NumberInputValue = props.value ?? ""
  const step = props.step ?? 1
  const stepOptions = {
    step,
    min,
    max,
    startValue: props.startValue ?? 0,
    allowNegative: props.allowNegative !== false
  }
  const getStyles = createStyles<NumberInputSelector, typeof props>({
    name: "NumberInput",
    classes: NumberInputClasses,
    props,
    varsResolver: numberInputVars
  })
  const send = (next: NumberInputValue | undefined) =>
    next === undefined || onChange === undefined ? undefined : onChange(next)
  const interactive = !disabled && onChange !== undefined

  const control = (direction: "up" | "down") => {
    const limit = direction === "up"
      ? typeof value === "number" && max !== undefined && value >= max
      : typeof value === "number" && min !== undefined && value <= min
    const isDisabled = disabled === true || limit
    const button = applyBox(
      h.button,
      inlineUnstyledButtonStyles(theme, props.unstyled, getStyles("control")),
      {
        mod: { direction },
        attrs: { type: "button", tabindex: "-1", "aria-hidden": "true", disabled: isDisabled ? "" : undefined }
      }
    ).children(
      h.svg
        .style({
          width: "var(--ni-chevron-size)",
          height: "var(--ni-chevron-size)",
          transform: direction === "up" ? "rotate(180deg)" : undefined
        })
        .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
        .children(
          h.path.attrs({ d: CHEVRON_PATH, fill: "currentColor", "fill-rule": "evenodd", "clip-rule": "evenodd" })
        )
    )
    if (!interactive || isDisabled) return button
    const next = direction === "up" ? incrementNumber(value, stepOptions) : decrementNumber(value, stepOptions)
    // Mantine steps on pointerdown and cancels mousedown so the field keeps its focus.
    return button
      .on("mousedown", () => undefined, { preventDefault: "always" })
      .on("pointerdown", () => send(next), { preventDefault: true })
  }
  const controls = applyBox(h.div, getStyles("controls")).children(control("up"), control("down"))

  const field = h.input.value(String(value))
  const bound = !interactive ? field : field
    .on("input", ({ value: text }) =>
      send(parseNumberInput(text, {
        allowNegative: props.allowNegative !== false,
        allowDecimal: props.allowDecimal !== false,
        decimalScale: props.decimalScale,
        allowLeadingZeros: props.allowLeadingZeros !== false,
        clampBehavior: props.clampBehavior ?? "blur",
        min,
        max
      })))
    .on("keydown", ({ key }) => {
      if (readOnly || props.withKeyboardEvents === false) return undefined
      if (key === "ArrowUp") return send(incrementNumber(value, stepOptions))
      if (key === "ArrowDown") return send(decrementNumber(value, stepOptions))
      return undefined
    }, { preventDefault: true })
    .on("blur", () => {
      let sanitized: NumberInputValue = value
      if (props.clampBehavior === "blur" && typeof sanitized === "number") sanitized = clamp(sanitized, min, max)
      if (props.trimLeadingZeroesOnBlur !== false && typeof sanitized === "string" && decimalPlaces(sanitized) < 15) {
        sanitized = clampAndSanitize(sanitized, min, max)
      }
      return sanitized !== value ? send(sanitized) : props.onBlur
    })
  const withFocus = interactive && props.onFocus !== undefined ? bound.on("focus", props.onFocus) : bound

  const size = props.size ?? "sm"
  const showControls = !(props.hideControls || readOnly || !canIncrement(value))
  return renderInputBase(h, withFocus, {
    ...props,
    value: undefined,
    onChange: undefined,
    size,
    // The wrapper takes NumberInput's root class before its own, as Mantine's `cx(classes.root, className)`.
    className: cx(NumberInputClasses.root, props.className),
    rightSection: showControls ? (present(props.rightSection) ? props.rightSection : controls) : props.rightSection,
    rightSectionPointerEvents: props.rightSectionPointerEvents ?? (disabled ? "none" : undefined),
    rightSectionWidth: props.rightSectionWidth ?? `var(--ni-right-section-width-${size})`
  }, {
    staticSelector: "NumberInput",
    fieldAttrs: {
      inputmode: "decimal",
      ...textFieldAttrs({ ...props, value: undefined, onChange: undefined }),
      type: "text"
    }
  }).root
}
