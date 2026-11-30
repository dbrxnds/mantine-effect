/**
 * JsonInput — Mantine `JsonInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/JsonInput` (Mantine 9): a `Textarea`
 * with the `JsonInput` static selector, `autocomplete="off"` and
 * `data-monospace`, that checks its text when it loses focus. Same DOM,
 * classes, ids and CSS variables (see `Input.ts` and `Textarea.ts`).
 *
 * The value is controlled: `value` in, `onChange(value)` out on every edit.
 * When the field loses focus with text `deserialize` can't read, it shows
 * `validationError` (or the invalid style alone) until it gets focus again;
 * with `formatOnBlur`, valid text is sent back through `onChange`
 * re-serialized with `indentSpaces`.
 *
 *   JsonInput(h, { label: "Config", value: model.config, onChange: (config) => Msg.UpdatedConfig({ config }),
 *     validationError: "Invalid JSON", formatOnBlur: true, autosize: true, minRows: 4 })
 *
 * Whether the text was valid when the field was left is interaction state
 * the caller wouldn't store, so it lives in a small headless component,
 * `JsonInputValidity`, keyed by the field's id: two JsonInputs in one
 * component need distinct ids, names or string labels.
 *
 * Declared divergences: State ownership (1): no `defaultValue` or `ref`.
 * Those of `Input.ts` too.
 */
import { UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { deriveInputId, present, useInputProps } from "./Input.ts"
import { Textarea, type TextareaOptions } from "./Textarea.ts"

export type { InputBaseSelector as JsonInputSelector } from "./Input.ts"

export interface JsonInputOptions<Msg> extends Omit<TextareaOptions<Msg>, "fieldPart" | "staticSelector"> {
  /** Formats valid text with `serialize` when the field loses focus. */
  readonly formatOnBlur?: boolean | undefined
  /** Shown when the text isn't valid; the invalid style alone when left out. */
  readonly validationError?: View.Input<Msg> | undefined
  /** Default `JSON.stringify`. */
  readonly serialize?: ((value: unknown, replacer: null, space: number) => string) | undefined
  /** Default `JSON.parse`. */
  readonly deserialize?: ((text: string) => unknown) | undefined
  /** Default `2`. */
  readonly indentSpaces?: number | undefined
}

/** Mantine's `validateJson`: empty text is valid. */
export const validateJson = (value: string, deserialize: (text: string) => unknown = JSON.parse): boolean => {
  if (value.trim().length === 0) return true
  try {
    deserialize(value)
    return true
  } catch {
    return false
  }
}

export const JsonInputValidityProps = Schema.Struct({
  /** Whether the current text is valid. */
  valid: Schema.Boolean,
  /** The text `formatOnBlur` sends on blur, or `null`. */
  formatted: Schema.NullOr(Schema.String)
})

export const JsonInputValidityModel = Schema.Struct({ valid: Schema.Boolean })

export const JsonInputValidityMessage = UiSchema.TaggedEnum({
  FocusedField: {},
  BlurredField: {}
})

export const JsonInputValidityEvents = UiSchema.TaggedEnum({
  Focused: {},
  Blurred: {},
  RequestedFormat: { value: Schema.String }
})

/**
 * Whether a JsonInput shows its text as valid, as Mantine's `valid` state:
 * the text's validity at first, `true` while focused, and the text's
 * validity once left.
 */
export const JsonInputValidity = Html.component({
  name: "JsonInputValidity",
  props: JsonInputValidityProps,
  model: JsonInputValidityModel,
  message: JsonInputValidityMessage,
  events: JsonInputValidityEvents,
  restore: false
}).make({
  init: ({ props }) => ({ valid: props.valid }),
  update: {
    FocusedField: ($) => $.evolve({ valid: true }).emit(JsonInputValidityEvents.Focused()),
    BlurredField: ($) => {
      const blurred = $.evolve({ valid: $.props.valid }).emit(JsonInputValidityEvents.Blurred())
      return $.props.formatted === null
        ? blurred
        : blurred.emit(JsonInputValidityEvents.RequestedFormat({ value: $.props.formatted }))
    }
  },
  parts: (p, model) => ({
    valid: model.valid,
    field: p.part("textarea", (b) =>
      b.on("focus", JsonInputValidityMessage.FocusedField())
        .on("blur", JsonInputValidityMessage.BlurredField()))
  })
})

export const JsonInput = <Msg>(h: Html.H<Msg>, options: JsonInputOptions<Msg> = {}) => {
  const props = useInputProps(
    "JsonInput",
    { serialize: JSON.stringify, deserialize: JSON.parse, indentSpaces: 2 } as Partial<JsonInputOptions<Msg>>,
    options
  )
  const value = props.value ?? ""
  const deserialize = props.deserialize ?? JSON.parse
  const serialize = props.serialize ?? JSON.stringify
  const valid = validateJson(value, deserialize)
  const formatted = props.formatOnBlur && !props.readOnly && valid && value.trim() !== ""
    ? serialize(deserialize(value), null, props.indentSpaces ?? 2)
    : null
  const id = deriveInputId(h, "JsonInput", props)
  const {
    formatOnBlur: _formatOnBlur,
    validationError,
    serialize: _serialize,
    deserialize: _deserialize,
    indentSpaces: _indentSpaces,
    onFocus,
    onBlur,
    onChange,
    ...textarea
  } = props
  return JsonInputValidity(h, {
    key: id,
    props: { valid, formatted },
    onEmit: {
      Focused: () => onFocus,
      Blurred: () => onBlur,
      RequestedFormat: ({ value }) => onChange?.(value)
    },
    view: (validity) =>
      Textarea(h, {
        ...textarea,
        id,
        value,
        onChange,
        autoComplete: "off",
        staticSelector: "JsonInput",
        error: validity.valid ? props.error : present(validationError) ? validationError : true,
        attrs: { ...props.attrs, "data-monospace": "true" },
        fieldPart: props.disabled ? undefined : validity.field
      })
  })
}
