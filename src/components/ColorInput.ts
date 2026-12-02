/**
 * ColorInput — Mantine `ColorInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ColorInput`. Same DOM (`InputWrapper >
 * Input` with the color preview in the left section and the eye dropper
 * button in the right one, and a `Popover` whose dropdown holds a
 * `ColorPicker`), classes, data attributes and CSS variables, so Mantine's
 * CSS styles it unchanged.
 *
 * The value is controlled: `value` comes in as an option, `onChange` maps
 * every new text (typed, picked, dropped by the eye dropper, or fixed on
 * blur) onto the caller's message and `onChangeEnd` each complete color.
 *
 *   ColorInput(h, { label: "Brand", value: model.brand, onChange: (brand) => Msg.ChangedBrand({ brand }) })
 *
 * Mantine keeps the dropdown's `opened` and the last valid value in React
 * state; here they're the Model of the headless `ColorInputState`, which
 * owns the picker (`ColorPickerState`, which starts over each time the
 * dropdown opens, as Mantine mounts a fresh `ColorPicker` in the dropdown), so a picked
 * swatch can close the dropdown (`closeOnColorSwatchClick`):
 *
 * - focus or a click on the input opens the dropdown; blur closes it and,
 *   with `fixOnBlur`, sends the last valid value;
 * - the eye dropper shows once the page has mounted and the browser has
 *   `EyeDropper` (the `DetectEyeDropper` mount), and its pick runs as the
 *   `OpenEyeDropper` Command;
 * - the dropdown is the `Popover` port's (`Popover.ts`: the kit's top
 *   layer), with Mantine's `fade`, 0ms by default, and cancels `mousedown` so
 *   the input keeps focus.
 *
 * Two inputs under one parent need a `key`.
 *
 * Declared divergences:
 * - State ownership: the caller owns `value`; `defaultValue` and `ref`
 *   aren't ported.
 * - Top layer: the dropdown is the `Popover` port's, with its own declared
 *   differences (the kit's portal and positioner, a `display: contents`
 *   wrapper around the target and the dropdown).
 */
import { Command, Component, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { ColorInputClasses } from "../core/classes.ts"
import {
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSize } from "../core/units.ts"
import { ActionIcon, type ActionIconOptions } from "./ActionIcon.ts"
import {
  type ColorFormat,
  type ColorPickerParts,
  type ColorPickerSelector,
  ColorPickerState,
  convertHsvaTo,
  drawColorPicker,
  isColorValid,
  parseColor
} from "./ColorPicker.ts"
import { ColorSwatch } from "./ColorSwatch.ts"
import {
  type InputBaseSelector,
  type InputFrameProps,
  type InputWrapperProps,
  renderInputFrame,
  resolveInputWrapper,
  useInputProps
} from "./Input.ts"
import { Popover, PopoverDropdown, type PopoverOptions, PopoverTarget } from "./Popover.ts"

export type ColorInputSelector =
  | InputBaseSelector
  | ColorPickerSelector
  | "dropdown"
  | "eyeDropperIcon"
  | "eyeDropperButton"
  | "colorPreview"

export interface ColorInputOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer">,
    InputWrapperProps<Msg>,
    BoxProps,
    StylesApiProps<ColorInputSelector>,
    ThemeProps
{
  /** Distinguishes two inputs rendered by one parent. */
  readonly key?: string | undefined
  readonly value?: string | undefined
  /** Maps every new text to the caller's message. */
  readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** Maps each complete color (typed, picked, dropped) to the caller's message. */
  readonly onChangeEnd?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
  readonly onClick?: NoInfer<Msg> | undefined
  /** Default `hex`. */
  readonly format?: ColorFormat | undefined
  /** Sends the last valid value on blur. Default `true`. */
  readonly fixOnBlur?: boolean | undefined
  /** The color preview in the left section. Default `true`. */
  readonly withPreview?: boolean | undefined
  /** The eye dropper button, where the browser supports it. Default `true`. */
  readonly withEyeDropper?: boolean | undefined
  readonly eyeDropperIcon?: View.Input<Msg> | undefined
  readonly eyeDropperButtonProps?: Partial<ActionIconOptions<Msg>> | undefined
  readonly closeOnColorSwatchClick?: boolean | undefined
  /** The input can't be typed in (the dropdown still picks). */
  readonly disallowInput?: boolean | undefined
  readonly readOnly?: boolean | undefined
  /** Default `true`. */
  readonly withPicker?: boolean | undefined
  readonly swatches?: ReadonlyArray<string> | undefined
  /** Default `7`. */
  readonly swatchesPerRow?: number | undefined
  /** The dropdown takes the input's width. */
  readonly fullWidth?: boolean | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly "aria-label"?: string | undefined
  /** Mantine's `popoverProps`. Default `transitionProps: { transition: "fade", duration: 0 }`. */
  readonly popoverProps?: Partial<Omit<PopoverOptions<Msg>, "children" | "opened">> | undefined
  /** Attributes on the `<input>`, as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

export const colorInputVars = (_: MantineTheme, { size }: { readonly size?: unknown }) => ({
  eyeDropperIcon: { "--ci-eye-dropper-icon-size": getSize(size, "ci-eye-dropper-icon-size") },
  eyeDropperButton: { "--ci-button-size": getSize(size, "ci-button-size") },
  colorPreview: { "--ci-preview-size": getSize(size, "ci-preview-size") }
})

const defaultProps = {
  format: "hex",
  fixOnBlur: true,
  withPreview: true,
  swatchesPerRow: 7,
  withPicker: true,
  popoverProps: { transitionProps: { transition: "fade", duration: 0 } },
  withEyeDropper: true,
  size: "sm",
  leftSectionPointerEvents: "none"
} as const

// ---------------------------------------------------------------------------
// The eye dropper
// ---------------------------------------------------------------------------

/** Mantine's `useEyeDropper` support check, after mount. */
export const DetectEyeDropper = Mount.make("DetectEyeDropper", {}, (node: HTMLInputElement) =>
  Effect.sync(() => {
    const view = node.ownerDocument.defaultView as (Window & { EyeDropper?: unknown; opr?: unknown }) | null
    if (!view) return false
    const opera = !!view.opr || view.navigator.userAgent.includes(" OPR/")
    return !opera && "EyeDropper" in view
  }))

export const ColorInputStateMessage = UiSchema.TaggedEnum({
  FocusedInput: {},
  BlurredInput: {},
  ClickedInput: {},
  ChangedInput: { value: Schema.String },
  ChangedValue: { value: Schema.String },
  ChangedFormat: { format: Schema.String },
  CompletedDetectEyeDropper: { supported: Schema.Boolean },
  ClickedEyeDropper: {},
  SucceededOpenEyeDropper: { color: Schema.String },
  ChangedPicker: { value: Schema.String },
  EndedPicker: { value: Schema.String },
  PickedSwatch: {}
})
export type ColorInputStateMessage = typeof ColorInputStateMessage.Type

/** Opens the browser's eye dropper and reports the picked color (nothing when cancelled). */
export const OpenEyeDropper = Command.make("OpenEyeDropper", {}, () =>
  Effect.tryPromise(() => {
    const EyeDropper = (globalThis as { EyeDropper?: new() => { open(): Promise<{ sRGBHex?: string }> } }).EyeDropper
    return EyeDropper === undefined ? Promise.resolve(undefined) : new EyeDropper().open()
  }).pipe(
    Effect.map((payload): ColorInputStateMessage | Component.Noop =>
      payload?.sRGBHex ? ColorInputStateMessage.SucceededOpenEyeDropper({ color: payload.sRGBHex }) : Component.noop
    ),
    Effect.orElseSucceed(() => Component.noop)
  ))

// ---------------------------------------------------------------------------
// ColorInputState
// ---------------------------------------------------------------------------

export const ColorInputStateProps = Schema.Struct({
  value: Schema.String,
  format: Schema.String,
  fixOnBlur: Schema.Boolean,
  closeOnColorSwatchClick: Schema.Boolean,
  /** The input sends its own `onFocus`/`onBlur`/`onClick` (the caller's messages). */
  disabled: Schema.Boolean
})
export type ColorInputStateProps = typeof ColorInputStateProps.Type

export const ColorInputStateModel = Schema.Struct({
  opened: Schema.Boolean,
  /** The last valid (or empty) value: what `fixOnBlur` sends back. */
  lastValid: Schema.String,
  eyeDropper: Schema.Boolean,
  format: Schema.String,
})
export type ColorInputStateModel = typeof ColorInputStateModel.Type

export const ColorInputStateEvents = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  ChangedEnd: { value: Schema.String },
  Focused: {},
  Blurred: {},
  Clicked: {}
})
export type ColorInputStateEvents = typeof ColorInputStateEvents.Type

/** The dropdown and the last valid value of a `ColorInput`, headless, with its picker. Use `ColorInput`. */
export const ColorInputState = Html.component({
  name: "ColorInput",
  props: ColorInputStateProps,
  model: ColorInputStateModel,
  message: ColorInputStateMessage,
  events: ColorInputStateEvents,
  restore: false
}).make({
  init: ({ props }) => ({
    opened: false,
    lastValid: isColorValid(props.value) || props.value.trim() === "" ? props.value : "",
    eyeDropper: false,
    format: props.format
  }),
  update: ($, message) => {
    const open = () => $.model.opened ? $.model : $.evolve({ opened: true })
    return ColorInputStateMessage.match(message, {
      FocusedInput: () => {
        const step = open()
        return (step === $.model ? $ : step as ReturnType<typeof $.evolve>).emit(ColorInputStateEvents.Focused())
      },
      ClickedInput: () => {
        const step = open()
        return (step === $.model ? $ : step as ReturnType<typeof $.evolve>).emit(ColorInputStateEvents.Clicked())
      },
      BlurredInput: () => {
        const fixed = $.props.fixOnBlur ? $.emit(ColorInputStateEvents.Changed({ value: $.model.lastValid })) : $
        return fixed.evolve({ opened: false }).emit(ColorInputStateEvents.Blurred())
      },
      ChangedInput: ({ value }) => {
        const changed = $.emit(ColorInputStateEvents.Changed({ value }))
        return isColorValid(value)
          ? changed.emit(ColorInputStateEvents.ChangedEnd({ value: convertHsvaTo($.props.format, parseColor(value)) }))
          : changed
      },
      ChangedValue: ({ value }) =>
        isColorValid(value) || value.trim() === "" ? $.evolve({ lastValid: value }) : $.model,
      ChangedFormat: ({ format }) =>
        format === $.model.format
          ? $.model
          : isColorValid($.props.value)
          ? $.evolve({ format }).emit(
            ColorInputStateEvents.Changed({ value: convertHsvaTo(format, parseColor($.props.value)) })
          )
          : $.evolve({ format }),
      CompletedDetectEyeDropper: ({ supported }) => $.evolve({ eyeDropper: supported }),
      ClickedEyeDropper: () => $.run(OpenEyeDropper.make({})),
      SucceededOpenEyeDropper: ({ color }) => {
        const value = convertHsvaTo($.props.format, parseColor(color))
        return $.emit(ColorInputStateEvents.Changed({ value })).emit(ColorInputStateEvents.ChangedEnd({ value }))
      },
      ChangedPicker: ({ value }) => $.emit(ColorInputStateEvents.Changed({ value })),
      EndedPicker: ({ value }) => $.emit(ColorInputStateEvents.ChangedEnd({ value })),
      PickedSwatch: () => $.props.closeOnColorSwatchClick ? $.evolve({ opened: false }) : $.model
    })
  },
  subscriptions: ({ props }) => [
    Subscription.make(
      "value",
      props.value,
      (value: string) => Stream.make(ColorInputStateMessage.ChangedValue({ value }))
    ),
    Subscription.make(
      "format",
      props.format,
      (format: string) => Stream.make(ColorInputStateMessage.ChangedFormat({ format }))
    )
  ],
  parts: (p, model) =>
    p.child(ColorPickerState, {
      // Not keyed per opening: the picker's parts draw the whole field, so a
      // new key would mount the input again and lose its focus.
      props: { value: p.props.value, format: p.props.format, opened: model.opened },
      onEmit: {
        Changed: ({ value }) => ColorInputStateMessage.ChangedPicker({ value }),
        ChangedEnd: ({ value }) => ColorInputStateMessage.EndedPicker({ value }),
        PickedSwatch: () => ColorInputStateMessage.PickedSwatch()
      },
      parts: (colorPicker) => ({
        ...colorPicker,
        opened: model.opened,
        eyeDropperSupported: model.eyeDropper,
        input: p.part("input", (b) => {
          const bound = b.onMount(
            DetectEyeDropper().pipe(
              Mount.map((supported) => ColorInputStateMessage.CompletedDetectEyeDropper({ supported }))
            )
          )
          return p.props.disabled
            ? bound
            : bound.on("focus", ColorInputStateMessage.FocusedInput())
              .on("blur", ColorInputStateMessage.BlurredInput())
              .on("click", ColorInputStateMessage.ClickedInput())
              .on("input", ({ value }) => ColorInputStateMessage.ChangedInput({ value }))
        }),
        eyeDropper: p.part("button", (b) => b.on("click", ColorInputStateMessage.ClickedEyeDropper()))
      })
    })
})

// ---------------------------------------------------------------------------
// ColorInput
// ---------------------------------------------------------------------------

/** Mantine's `EyeDropperIcon`. */
const EyeDropperIcon = <Msg>(h: Html.H<Msg>, styles: { readonly className: string; readonly style: Readonly<Record<string, string>> }) =>
  h.svg.attrs({
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    fill: "none",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  }).style({
    width: "var(--ci-eye-dropper-icon-size)",
    height: "var(--ci-eye-dropper-icon-size)",
    ...styles.style
  } as Html.Style).class(styles.className).children(
    h.path.attrs({ stroke: "none", d: "M0 0h24v24H0z", fill: "none" }),
    h.path.attr("d", "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"),
    h.path.attr("d", "M12 3l0 4"),
    h.path.attr("d", "M12 21l0 -3"),
    h.path.attr("d", "M3 12l4 0"),
    h.path.attr("d", "M21 12l-3 0"),
    h.path.attr("d", "M12 12l0 .01")
  )

/** Mantine's `ColorInput`. */
export const ColorInput = <Msg>(h: Html.H<Msg>, options: ColorInputOptions<Msg> = {}) => {
  const props = useInputProps("ColorInput", defaultProps as Partial<ColorInputOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<"eyeDropperIcon" | "eyeDropperButton" | "colorPreview", typeof props>({
    name: "ColorInput",
    classes: ColorInputClasses,
    props: { ...props, className: undefined, style: undefined },
    rootSelector: "wrapper" as any,
    varsResolver: colorInputVars
  })
  const value = props.value ?? ""
  const format = props.format ?? "hex"
  const readOnly = props.readOnly === true
  const disabled = props.disabled === true
  const valid = isColorValid(value)
  const wrapper = resolveInputWrapper(h, { ...props, labelElement: "label" }, {
    staticSelector: "ColorInput",
    idName: "ColorInput"
  })
  const inputId = wrapper.ctx.inputId
  const popoverDisabled = disabled || readOnly ||
    (props.withPicker === false && (!Array.isArray(props.swatches) || props.swatches.length === 0))
  const preview = getStyles("colorPreview")

  return ColorInputState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      value,
      format,
      fixOnBlur: props.fixOnBlur !== false,
      closeOnColorSwatchClick: props.closeOnColorSwatchClick === true,
      disabled
    },
    onEmit: {
      Changed: ({ value }) => props.onChange?.(value),
      ChangedEnd: ({ value }) => props.onChangeEnd?.(value),
      Focused: () => props.onFocus,
      Blurred: () => props.onBlur,
      Clicked: () => props.onClick
    },
    view: (colorInput) => {
      const parts = colorInput as unknown as ColorPickerParts & {
        readonly opened: boolean
        readonly eyeDropperSupported: boolean
        readonly input: <B>(element: B) => B
        readonly eyeDropper: <B>(element: B) => B
      }
      const eyeDropperButton = getStyles("eyeDropperButton", {
        className: props.eyeDropperButtonProps?.className,
        style: props.eyeDropperButtonProps?.style
      })
      const eyeDropper = props.withEyeDropper !== false && !disabled && !readOnly && parts.eyeDropperSupported
        ? ActionIcon(h, {
          ...props.eyeDropperButtonProps,
          theme,
          className: eyeDropperButton.className,
          style: eyeDropperButton.style as Html.Style,
          variant: "subtle",
          color: "gray",
          unstyled: props.unstyled,
          renderRoot: (root) => parts.eyeDropper(root)
        }).children(props.eyeDropperIcon ?? EyeDropperIcon(h, getStyles("eyeDropperIcon")))
        : undefined
      const popover: PopoverOptions<Msg> = {
        ...(props.key === undefined ? {} : { key: `${props.key}:popover` }),
        theme,
        staticSelector: "ColorInput",
        position: "bottom-start",
        offset: 5,
        id: inputId,
        width: props.fullWidth ? "target" : undefined,
        ...props.popoverProps,
        opened: parts.opened,
        classNames: props.classNames as any,
        styles: props.styles as any,
        unstyled: props.unstyled,
        withRoles: false,
        disabled: popoverDisabled,
        children: (popoverContext) => {
          const field = PopoverTarget(popoverContext, parts.input(h.input).value(value))
          const frame = renderInputFrame(h, field, {
            ...props,
            vars: undefined,
            pointer: props.disallowInput,
            leftSection: props.leftSection ??
              (props.withPreview !== false
                ? ColorSwatch(h, {
                  theme,
                  color: valid ? value : "#fff",
                  size: "var(--ci-preview-size)",
                  className: preview.className,
                  style: preview.style as Html.Style
                })
                : undefined),
            rightSection: props.rightSection ?? eyeDropper
          }, {
            staticSelector: "ColorInput",
            ctx: wrapper.ctx,
            fieldAttrs: {
              autocomplete: "off",
              ...props.attrs,
              placeholder: props.placeholder,
              name: props.name,
              "aria-label": props["aria-label"],
              spellcheck: "false",
              readonly: props.disallowInput || readOnly ? "" : undefined
            }
          })
          return [
            frame,
            PopoverDropdown(popoverContext, { className: ColorInputClasses.dropdown })
              .on("mousedown", () => undefined, { preventDefault: "always" })
              .children(
                drawColorPicker(h, {
                  theme,
                  staticSelector: "ColorInput",
                  value,
                  format,
                  swatches: props.swatches,
                  swatchesPerRow: props.swatchesPerRow,
                  withPicker: props.withPicker,
                  size: typeof props.size === "string" ? props.size : undefined,
                  focusable: false,
                  unstyled: props.unstyled,
                  styles: props.styles as any,
                  classNames: props.classNames as any,
                  attributes: props.attributes as any,
                  fullWidth: props.fullWidth
                }, parts)
              )
          ]
        }
      }
      return wrapper.render(Popover(h, popover) as View.Input<Msg>) as unknown as View.Content<Msg>
    }
  })
}

