/**
 * PillsInput and PillsInputField — Mantine `PillsInput` (and
 * `PillsInput.Field`) on Effect UI, plus `PillsInputRequests`, the headless
 * component that lets one keystroke of a pills field ask its caller for
 * several things, as `MultiSelect` and `TagsInput` need.
 *
 * Upstream: `@mantine/core/components/PillsInput`. Same DOM (`InputWrapper`
 * root, `Input` wrapper, a `div.input` with `data-no-overflow` holding the
 * caller's pills and the field), classes (`mantine-PillsInput-*`,
 * `mantine-PillsInputField-field`), data attributes (`data-type`,
 * `data-pointer`, `data-disabled`) and CSS variables.
 *
 * Mantine shares the field's ids, size and disabled state through React
 * context. Here `children` gets them as a value:
 *
 *   PillsInput(h, {
 *     label: "Tags",
 *     children: (pillsInput) =>
 *       PillGroup(h).children(
 *         model.tags.map((tag) => Pill(h, { withRemoveButton: true, onRemove: Msg.RemovedTag({ tag }) }).children(tag)),
 *         PillsInputField(h, { pillsInput, value: model.draft, onChange: (draft) => Msg.UpdatedDraft({ draft }) })
 *       )
 *   })
 *
 * A press or a click anywhere on the box but a pill's remove button
 * focuses the field (cancelling the `mousedown`), as Mantine's. Inside a `Combobox`, pass the `combobox`: the
 * box becomes its `ComboboxDropdownTarget` (the kit's input group, which
 * does the focusing) and the field its `ComboboxEventsTarget`.
 *
 * Declared divergences:
 * - Composition: the PillsInput context (`fieldRef`, size, disabled,
 *   `hasError`, variant) and the input wrapper's ids reach the field as the
 *   `pillsInput` value handed to `children`.
 * - State ownership: the field's text is controlled (`value` + `onChange`).
 *   Mantine's `fieldRef.current.focus()` on press is a mount on the box
 *   (outside a combobox) or the kit's input group (inside one).
 */
import { Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { PillsInputClasses } from "../core/classes.ts"
import { applyBox, type BoxProps, createStyles, type Mod, type StylesApiProps, type ThemeProps, useProps } from "../core/styles.ts"
import { type ComboboxContext, ComboboxDropdownTarget, ComboboxEventsTarget } from "./Combobox.ts"
import {
  type InputBaseSelector,
  type InputFrameProps,
  type InputSize,
  type InputVariant,
  type InputWrapperProps,
  renderInputFrame,
  resolveInputWrapper
} from "./Input.ts"

// ---------------------------------------------------------------------------
// PillsInput
// ---------------------------------------------------------------------------

/** What `PillsInput` hands its children: Mantine's `PillsInputContext` and the wrapper's ids. */
export interface PillsInputContext<Msg> {
  readonly h: Html.H<Msg>
  readonly size: InputSize
  readonly disabled: boolean
  readonly hasError: boolean
  readonly variant: InputVariant | undefined
  readonly inputId: string
  readonly describedBy: string | undefined
  readonly combobox: ComboboxContext<Msg> | undefined
}

export interface PillsInputOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "multiline" | "withAria">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<InputBaseSelector>,
    ThemeProps
{
  readonly id?: string | undefined
  readonly name?: string | undefined
  /** Mantine's `__staticSelector` (`MultiSelect`, `TagsInput`). `PillsInput` by default. */
  readonly staticSelector?: string | undefined
  /** The combobox whose dropdown is placed against the box. */
  readonly combobox?: ComboboxContext<Msg> | undefined
  /** Attributes on the box (`data-expanded`…). */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  readonly children: (pillsInput: PillsInputContext<Msg>) => View.Input<Msg, any>
}

/**
 * Mantine's `PillsInput.onMouseDown`/`onClick`: a press on the box, outside
 * the field, focuses the field and keeps the press from taking focus; a
 * click (a label's included) focuses it too. A pill's remove button stops
 * both in Mantine, so a press on a button in the box is left alone.
 */
export const FocusPillsInputField = Mount.makeStream(
  "FocusPillsInputField",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const onRemove = (event: Event) => {
            const button = (event.target as Element | null)?.closest?.("button")
            return button !== null && button !== undefined && node.contains(button)
          }
          const onMouseDown = (event: MouseEvent) => {
            const field = node.querySelector<HTMLInputElement>("input")
            if (field === null || event.target === field || onRemove(event)) return
            event.preventDefault()
            field.focus()
          }
          const onClick = (event: MouseEvent) => {
            const field = node.querySelector<HTMLInputElement>("input")
            if (field === null || onRemove(event) || node.closest("fieldset")?.disabled) return
            event.preventDefault()
            field.focus()
          }
          const controller = new AbortController()
          node.addEventListener("mousedown", onMouseDown, { signal: controller.signal })
          node.addEventListener("click", onClick, { signal: controller.signal })
          return controller
        }),
        (controller) => Effect.sync(() => controller.abort())
      )
    )
)

/** Mantine's `PillsInput`: an `InputBase` whose input is a `div` holding the pills and the field. Returns the root. */
export const PillsInput = <Msg>(h: Html.H<Msg>, options: PillsInputOptions<Msg>) => {
  const props = useProps("PillsInput", { size: "sm" } as Partial<PillsInputOptions<Msg>>, options)
  const staticSelector = props.staticSelector ?? "PillsInput"
  const size = props.size ?? "sm"
  const wrapper = resolveInputWrapper(h, { ...props, size } as any, { staticSelector, idName: staticSelector })
  const ctx: PillsInputContext<Msg> = {
    h,
    size,
    disabled: props.disabled === true,
    hasError: props.error !== undefined && props.error !== null && props.error !== false && props.error !== "",
    variant: props.variant,
    inputId: wrapper.ctx.inputId,
    describedBy: wrapper.ctx.describedBy,
    combobox: props.combobox
  }
  const box = h.div.children(props.children(ctx) as any)
  const anchored = props.combobox === undefined
    ? box.onMount(FocusPillsInputField({}) as any)
    : ComboboxDropdownTarget(props.combobox, box)
  const frame = renderInputFrame(h, anchored as any, { ...props, size, multiline: true, withAria: false } as any, {
    staticSelector,
    ctx: wrapper.ctx,
    fieldAttrs: { "data-no-overflow": "true", ...props.attrs }
  })
  return wrapper.render(frame)
}

// ---------------------------------------------------------------------------
// PillsInputField
// ---------------------------------------------------------------------------

export type PillsInputFieldSelector = "field"

export interface PillsInputFieldOptions<Msg> extends BoxProps, StylesApiProps<PillsInputFieldSelector>, ThemeProps {
  /** What the `PillsInput` around it handed its children. */
  readonly pillsInput?: PillsInputContext<Msg> | undefined
  /** `visible` by default; `hidden` hides the field but keeps it focusable. */
  readonly type?: "auto" | "visible" | "hidden" | undefined
  readonly disabled?: boolean | undefined
  readonly pointer?: boolean | undefined
  readonly id?: string | undefined
  readonly value?: string | undefined
  readonly placeholder?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly required?: boolean | undefined
  readonly name?: string | undefined
  readonly autoComplete?: string | undefined
  readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
  readonly mod?: Mod | undefined
  /** Attributes written last, as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /**
   * Applies a part to the field before it's drawn (`ComboboxEventsTarget`
   * is applied when the `PillsInput` has a `combobox`). Parts win over
   * attributes set before them, so Mantine's attributes come after.
   */
  readonly part?: (<B>(element: B) => B) | undefined
}

/** Mantine's `PillsInput.Field`: the text field among the pills. */
export const PillsInputField = <Msg>(h: Html.H<Msg>, options: PillsInputFieldOptions<Msg> = {}) => {
  const props = useProps("PillsInputField", { type: "visible" } as Partial<PillsInputFieldOptions<Msg>>, options)
  const ctx = props.pillsInput
  const getStyles = createStyles<PillsInputFieldSelector, typeof props>({
    name: "PillsInputField",
    classes: PillsInputClasses,
    props,
    rootSelector: "field"
  })
  const disabled = props.disabled === true || ctx?.disabled === true
  let field: any = h.input
  if (props.part !== undefined) field = props.part(field)
  if (ctx?.combobox !== undefined) field = ComboboxEventsTarget(ctx.combobox, field, { autoComplete: props.autoComplete })
  if (props.value !== undefined) field = field.value(props.value)
  field = applyBox(field, getStyles("field"), {
    mod: [{ disabled, pointer: props.pointer }, props.mod],
    box: props,
    theme: props.theme,
    attrs: {
      "data-type": props.type,
      disabled: disabled ? "" : undefined,
      placeholder: props.placeholder,
      readonly: props.readOnly ? "" : undefined,
      required: props.required ? "" : undefined,
      name: props.name,
      ...(ctx?.combobox === undefined ? { autocomplete: props.autoComplete } : {}),
      ...props.attrs,
      id: ctx?.inputId ?? props.id,
      "aria-invalid": ctx === undefined ? undefined : String(ctx.hasError),
      "aria-describedby": ctx?.describedBy,
      type: "text"
    }
  })
  if (disabled) return field
  if (props.onChange !== undefined) {
    const onChange = props.onChange
    field = field.on("input", ({ value }: { readonly value: string }) => onChange(value))
  }
  if (props.onFocus !== undefined) field = field.on("focus", props.onFocus)
  if (props.onBlur !== undefined) field = field.on("blur", props.onBlur)
  return field
}

// ---------------------------------------------------------------------------
// PillsInputRequests: several requests from one act on the field
// ---------------------------------------------------------------------------

/**
 * What one act on a pills field asks for, in order. Mantine calls several
 * of its callbacks for one keystroke (a tag added: `onChange`, then
 * `onSearchChange("")`); each is one of these.
 */
export const PillsInputRequestsEvents = UiSchema.TaggedEnum({
  RequestedValue: { value: Schema.Array(Schema.String) },
  RequestedSearch: { search: Schema.String },
  /** A value was removed (Mantine's `onRemove`). */
  Removed: { value: Schema.String },
  /** A tag already among the values was typed (`onDuplicate`). */
  Duplicated: { value: Schema.String },
  /** The values are full (`onMaxValues`, `onMaxTags`). */
  ReachedMax: { value: Schema.String },
  /** Text was submitted as a tag (`onOptionSubmit`). */
  Submitted: { value: Schema.String },
  /** Space on a closed, non-searchable field asks to open the dropdown. */
  RequestedOpen: {},
  /** The blur asks to close the dropdown, after what it adds (TagsInput's `onBlur`). */
  RequestedClose: {}
})
export type PillsInputRequestsEvents = typeof PillsInputRequestsEvents.Type

const Requests = Schema.Array(PillsInputRequestsEvents)

export const PillsInputRequestsMessage = UiSchema.TaggedEnum({
  PressedFieldKey: { requests: Requests },
  PastedField: { requests: Requests },
  BlurredField: { requests: Requests },
  PressedRemove: { requests: Requests }
})
export type PillsInputRequestsMessage = typeof PillsInputRequestsMessage.Type

/** What a key, a paste or a blur on the field asks for; `undefined` or `[]` leaves it alone. */
export interface PillsFieldHandlers {
  readonly keydown?: ((key: Html.KeyPayload) => ReadonlyArray<PillsInputRequestsEvents> | undefined) | undefined
  readonly paste?: ((text: string) => ReadonlyArray<PillsInputRequestsEvents> | undefined) | undefined
  readonly blur?: (() => ReadonlyArray<PillsInputRequestsEvents> | undefined) | undefined
}

const relay = (requests: ReadonlyArray<PillsInputRequestsEvents> | undefined) =>
  requests === undefined || requests.length === 0 ? undefined : requests

/**
 * A headless component for the field of a `MultiSelect` or `TagsInput`: its
 * `field` part takes what each key, paste and blur asks for (worked out by
 * the caller's view, which knows the values) and emits those requests one
 * by one, so the caller maps each to its own message. A handled key or
 * paste is cancelled. Its `remove` part does the same for a pill's remove
 * button (Mantine's pill `onRemove` calls `onChange`, then `onRemove`).
 */
export const PillsInputRequests = Html.component({
  name: "PillsInputRequests",
  model: Schema.Struct({}),
  message: PillsInputRequestsMessage,
  events: PillsInputRequestsEvents,
  restore: false
}).make({
  init: () => ({}),
  update: ($, message) => {
    let step: any = $
    for (const request of message.requests) step = step.emit(request)
    return step === $ ? $.model : step
  },
  parts: (p) => ({
    field: p.part("input", (b, handlers: PillsFieldHandlers) => {
      let out: any = b
      if (handlers.keydown !== undefined) {
        const keydown = handlers.keydown
        out = out.on("keydown", (key: Html.KeyPayload) => {
          const requests = relay(keydown(key))
          return requests === undefined ? undefined : PillsInputRequestsMessage.PressedFieldKey({ requests })
        }, { preventDefault: true })
      }
      if (handlers.paste !== undefined) {
        const paste = handlers.paste
        out = out.on("paste", ({ text }: { readonly text: string }) => {
          const requests = relay(paste(text))
          return requests === undefined ? undefined : PillsInputRequestsMessage.PastedField({ requests })
        }, { preventDefault: true })
      }
      if (handlers.blur !== undefined) {
        const blur = handlers.blur
        out = out.on("blur", () => {
          const requests = relay(blur())
          return requests === undefined ? undefined : PillsInputRequestsMessage.BlurredField({ requests })
        })
      }
      return out
    }),
    /** A pill's remove button (`Pill`'s `removePart`): a press emits `requests`. */
    remove: p.part("button", (b, requests: ReadonlyArray<PillsInputRequestsEvents>) =>
      b.on("click", () => PillsInputRequestsMessage.PressedRemove({ requests })))
  })
})
