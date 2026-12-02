/**
 * Radio — Mantine `Radio`, `RadioGroup`, `RadioIndicator`, `RadioCard` and
 * `RadioIcon` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Radio`. Same DOM (a native
 * `<input type="radio">` inside `InlineInput`), classes, data attributes,
 * ids, ARIA and CSS variables; Mantine's CSS reads `:checked`, so the input
 * stays native.
 *
 *   RadioGroup(h, {
 *     label: "Plan",
 *     value: model.plan,
 *     onChange: (plan) => Msg.PickedPlan({ plan }),
 *     children: (group) => [
 *       Radio(h, { label: "Free", ...group.item("free") }),
 *       Radio(h, { label: "Pro", ...group.item("pro") })
 *     ]
 *   })
 *
 * A radio alone takes `checked` and `onChange(checked)`; the browser only
 * sends `change` when a radio becomes checked.
 *
 * `RadioCard`s with a `name` (their own or the group's) move between each
 * other with the arrow keys, as Mantine's: the `NavigateRadioCards` mount
 * finds the cards of that name in the document, focuses the next or
 * previous one and clicks it, so its own `onChange` runs. Left and Right
 * follow the reading direction.
 *
 * Declared divergences:
 * - State ownership: the caller owns `checked` (and a group's `value`); no
 *   `defaultValue`, `ref` or `rootRef`.
 * - Composition: groups pass their state through `children: (group) => …`
 *   instead of React context (see `Checkbox.ts`); the group's `name` is
 *   `name`, else derived from its path as `h.id("mantine-RadioGroup", label)`.
 *   `RadioIndicator` takes `checked` from the caller instead of the card's
 *   context. The reading direction Mantine takes from `DirectionProvider`'s
 *   context is the card's `dir` option, else the card's CSS `direction`.
 *   `icon` is a function from `{ className, style }` to a view.
 */
import { Mount, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { RadioCardClasses, RadioClasses, RadioIndicatorClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import {
  bindCheck,
  inlineControlColors,
  inlineDescribedBy,
  inlineInputId,
  renderGroup,
  renderInlineControl
} from "./Checkbox.ts"
import {
  type InlineInputProps,
  type InlineInputSelector,
  type InputsGroupProps,
  inlineUnstyledButtonStyles
} from "./InlineInput.ts"
import { deriveInputId, type InputWrapperSelector, present } from "./Input.ts"

export type RadioVariant = "filled" | "outline" | "light" | (string & {})
export type RadioSelector = InlineInputSelector | "inner" | "radio" | "icon"

export interface RadioIconProps {
  readonly className: string
  readonly style: Html.Style
}

export interface RadioIconOptions extends Partial<RadioIconProps> {
  /** Width and height, in px or any CSS length. */
  readonly size?: number | string | undefined
}

/** Mantine's `RadioIcon`: the dot. */
export const RadioIcon = <Msg>(h: Html.H<Msg>, { className, style, size }: RadioIconOptions = {}) => {
  let svg = h.svg.attrs({ xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 5 5", "aria-hidden": "true" })
  const merged: Html.Style = {
    ...(size === undefined ? {} : { width: rem(size), height: rem(size) }),
    ...style
  }
  if (className) svg = svg.class(className)
  if (Object.keys(merged).length > 0) svg = svg.style(merged)
  return svg.children(h.circle.attrs({ cx: "2.5", cy: "2.5", r: "2.5", fill: "currentColor" }))
}

interface RadioColorProps {
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly iconColor?: string | undefined
  readonly variant?: RadioVariant | undefined
  readonly autoContrast?: boolean | undefined
}

export const radioVars = (theme: MantineTheme, props: RadioColorProps) => {
  const colors = inlineControlColors(theme, props)
  return {
    root: {
      "--radio-size": getSize(props.size, "radio-size"),
      "--radio-radius": props.radius === undefined ? undefined : getRadius(props.radius),
      "--radio-color": colors.color,
      "--radio-bg": colors.bg,
      "--radio-icon-color": colors.iconColor,
      "--radio-icon-size": getSize(props.size, "radio-icon-size")
    }
  }
}

export const radioIndicatorVars = (theme: MantineTheme, props: RadioColorProps) => {
  const colors = inlineControlColors(theme, props)
  return {
    indicator: {
      "--radio-size": getSize(props.size, "radio-size"),
      "--radio-radius": props.radius === undefined ? undefined : getRadius(props.radius),
      "--radio-color": colors.color,
      "--radio-bg": colors.bg,
      "--radio-icon-size": typeof props.size === "number"
        ? `calc(${getSize(props.size, "radio-size")} * 0.4)`
        : getSize(props.size, "radio-icon-size"),
      "--radio-icon-color": colors.iconColor
    }
  }
}

const drawIcon = <Msg>(
  h: Html.H<Msg>,
  icon: ((props: RadioIconProps) => View.Input<Msg>) | undefined,
  props: RadioIconProps
): View.Input<Msg> => icon ? icon(props) : RadioIcon(h, props)

// ---------------------------------------------------------------------------
// Radio
// ---------------------------------------------------------------------------

export interface RadioOptions<Msg>
  extends RadioColorProps, InlineInputProps<Msg>, BoxProps, StylesApiProps<RadioSelector>, ThemeProps
{
  readonly id?: string | undefined
  readonly name?: string | undefined
  readonly value?: string | undefined
  readonly checked?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  /** Styles the input red while `error` is set. Default `true`. */
  readonly withErrorStyles?: boolean | undefined
  readonly "aria-describedby"?: string | undefined
  /** Attributes on the root (Mantine's `wrapperProps`). */
  readonly wrapperProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly icon?: ((props: RadioIconProps) => View.Input<Msg>) | undefined
  /** Maps the new checked state to the caller's message (a radio only reports becoming checked). */
  readonly onChange?: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Set by `group.item`: the group's size, used when `size` isn't given. */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
  /** Set by `group.item`: the group's `disabled`, which wins over the radio's own when set (Mantine's `ctx.disabled ?? disabled`). */
  readonly groupDisabled?: boolean | undefined
}

/** Mantine's `Radio`. Returns the root. */
export const Radio = <Msg>(h: Html.H<Msg>, options: RadioOptions<Msg> = {}) => {
  const resolved = useProps(
    "Radio",
    { labelPosition: "right", withErrorStyles: true } as Partial<RadioOptions<Msg>>,
    options
  )
  const props = resolved.groupDisabled === undefined ? resolved : { ...resolved, disabled: resolved.groupDisabled }
  const getStyles = createStyles<RadioSelector, typeof props>({
    name: "Radio",
    classes: RadioClasses,
    props,
    varsResolver: radioVars
  })
  const id = inlineInputId(h, "Radio", props)
  const icon = getStyles("icon")
  const radio = applyBox(
    bindCheck(h.input, props.checked, props.onChange, props),
    getStyles("radio", { focusable: true, variant: props.variant }),
    {
      mod: { error: present(props.error), "with-error-styles": props.withErrorStyles },
      // Mantine's order: the caller's own attributes (`...rest`) come before `id`.
      attrs: {
        ...(props["aria-describedby"] === undefined ? {} : { "aria-describedby": "" }),
        value: props.value,
        name: props.name,
        disabled: props.disabled ? "" : undefined,
        id,
        type: "radio",
        readonly: props.readOnly ? "" : undefined,
        "aria-describedby": inlineDescribedBy(id, props.description, props.error, props["aria-describedby"])
      }
    }
  )
  const inner = applyBox(h.div, getStyles("inner"), { mod: { "label-position": props.labelPosition } }).children(
    radio,
    drawIcon(h, props.icon, { className: icon.className, style: icon.style as Html.Style })
  )
  return renderInlineControl(h, [inner], {
    staticSelector: "Radio",
    props,
    root: getStyles("root"),
    id,
    size: props.size ?? props.groupSize,
    labelPosition: props.labelPosition,
    label: props.label,
    description: props.description,
    error: props.error,
    disabled: props.disabled,
    variant: props.variant,
    mod: props.mod,
    attrs: { "data-checked": props.checked ? "true" : undefined, ...props.wrapperProps }
  })
}

// ---------------------------------------------------------------------------
// RadioGroup
// ---------------------------------------------------------------------------

/** What a radio or card in a group takes from it. */
export interface RadioGroupItem<Msg> {
  readonly value: string
  readonly name: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => NoInfer<Msg> | undefined
  /** The group's `disabled`: a radio takes it over its own; a card ignores it, as Mantine's. */
  readonly groupDisabled?: boolean | undefined
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

/** A single-value group as its items see it: Mantine's `RadioGroupContext`. */
export interface RadioGroupState<Msg> {
  readonly value: string | null
  readonly name: string
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly disabled?: boolean | undefined
  /** The options of the radio at `value`: its name, whether it's checked, and the group's `onChange` with it. */
  readonly item: (value: string) => RadioGroupItem<Msg>
}

export interface RadioGroupOptions<Msg>
  extends InputsGroupProps<Msg>, BoxProps, StylesApiProps<InputWrapperSelector>, ThemeProps
{
  readonly value?: string | null | undefined
  /** Maps the picked value to the caller's message. */
  readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** The radios' `name`. Derived from the group's path when left out. */
  readonly name?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** The radios, given the group (`group.item(value)`). */
  readonly children?: ((group: RadioGroupState<Msg>) => View.Input<Msg>) | undefined
}

/** Mantine's `Radio.Group`: a `role="radiogroup"` with label, description and error. Returns the root. */
export const RadioGroup = <Msg>(h: Html.H<Msg>, options: RadioGroupOptions<Msg> = {}) => {
  const props = useProps("RadioGroup", null, options)
  const name = props.name ?? deriveInputId(h, "RadioGroup", { id: undefined, label: props.label })
  const value = props.value ?? null
  const onChange = props.onChange
  const group: RadioGroupState<Msg> = {
    value,
    name,
    size: props.size,
    disabled: props.disabled,
    item: (item) => ({
      value: item,
      name,
      checked: value === item,
      onChange: () => props.readOnly || onChange === undefined ? undefined : onChange(item),
      ...(props.disabled !== undefined ? { groupDisabled: props.disabled } : {}),
      ...(props.size !== undefined ? { groupSize: props.size } : {})
    })
  }
  const { name: _name, disabled: _disabled, readOnly: _readOnly, ...wrapperProps } = props
  return renderGroup(h, wrapperProps, { staticSelector: "RadioGroup", role: "radiogroup" }, props.children?.(group))
}

// ---------------------------------------------------------------------------
// RadioIndicator
// ---------------------------------------------------------------------------

export type RadioIndicatorSelector = "indicator" | "icon"

export interface RadioIndicatorOptions<Msg>
  extends RadioColorProps, BoxProps, StylesApiProps<RadioIndicatorSelector>, ThemeProps
{
  readonly checked?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly icon?: ((props: RadioIconProps) => View.Input<Msg>) | undefined
}

/** Mantine's `Radio.Indicator`: a radio's look without an input, for cards. Returns the root. */
export const RadioIndicator = <Msg>(h: Html.H<Msg>, options: RadioIndicatorOptions<Msg> = {}) => {
  const props = useProps("RadioIndicator", null, options)
  const getStyles = createStyles<RadioIndicatorSelector, typeof props>({
    name: "RadioIndicator",
    classes: RadioIndicatorClasses,
    props,
    rootSelector: "indicator",
    varsResolver: radioIndicatorVars
  })
  const icon = getStyles("icon")
  return applyBox(h.div, getStyles("indicator", { variant: props.variant }), {
    variant: props.variant,
    size: props.size,
    theme: props.theme,
    box: props,
    mod: [{ checked: props.checked === true, disabled: props.disabled }, props.mod]
  }).children(drawIcon(h, props.icon, { className: icon.className, style: icon.style as Html.Style }))
}

// ---------------------------------------------------------------------------
// RadioCard
// ---------------------------------------------------------------------------

const ARROWS: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"])

/**
 * Mantine's `RadioCard` keydown: an arrow key (by `code`) focuses and clicks
 * the next or previous `[role="radio"][name=…]` in the document, wrapping.
 * Returns whether it handled the key.
 */
export const navigateRadioCards = (
  card: HTMLElement,
  event: { readonly code: string; readonly target: EventTarget | null; preventDefault(): void },
  name: string,
  dir: "ltr" | "rtl"
): boolean => {
  if (!name || !ARROWS.has(event.code)) return false
  event.preventDefault()
  const siblings = Array.from(
    card.ownerDocument.querySelectorAll<HTMLElement>(`[role="radio"][name="${name}"]`)
  )
  const current = siblings.findIndex((element) => element === event.target)
  const next = current + 1 >= siblings.length ? 0 : current + 1
  const previous = current - 1 < 0 ? siblings.length - 1 : current - 1
  const target = event.code === "ArrowDown"
    ? next
    : event.code === "ArrowUp"
    ? previous
    : event.code === "ArrowLeft"
    ? (dir === "ltr" ? previous : next)
    : (dir === "ltr" ? next : previous)
  siblings[target]?.focus()
  siblings[target]?.click()
  return true
}

/** Listens for the arrow keys on a card, as Mantine's `RadioCard` `onKeyDown`. Sends nothing. */
export const NavigateRadioCards = Mount.makeStream(
  "NavigateRadioCards",
  { args: { name: Schema.String, dir: Schema.optional(Schema.Literals(["ltr", "rtl"])) } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function*() {
        let current = args
        const onKeyDown = (event: KeyboardEvent) => {
          const dir = current.dir ?? (getComputedStyle(node).direction === "rtl" ? "rtl" : "ltr")
          navigateRadioCards(node, event, current.name, dir)
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => node.addEventListener("keydown", onKeyDown)),
          () => Effect.sync(() => node.removeEventListener("keydown", onKeyDown))
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(Effect.forkScoped)
      })
    )
)

export interface RadioCardOptions<Msg> extends BoxProps, StylesApiProps<"card">, ThemeProps {
  readonly checked?: boolean | undefined
  readonly value?: string | undefined
  /** The cards' shared name; the arrow keys move between cards of one name. */
  readonly name?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** Default `true`. */
  readonly withBorder?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** The reading direction for Left and Right. Default: the card's CSS `direction`. */
  readonly dir?: "ltr" | "rtl" | undefined
  /** Sent on click (Mantine's group `onChange(value)` through `group.item`). */
  readonly onChange?: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Ignored: lets `group.item(value)` spread in. */
  readonly groupSize?: unknown
  /** Ignored, as Mantine's card ignores the group's `disabled`. */
  readonly groupDisabled?: unknown
}

/**
 * Mantine's `Radio.Card`: a `role="radio"` button. `.children(...)` lands in
 * it; put a `RadioIndicator` with the same `checked` inside.
 */
export const RadioCard = <Msg>(h: Html.H<Msg>, options: RadioCardOptions<Msg> = {}) => {
  const props = useProps("RadioCard", { withBorder: true } as Partial<RadioCardOptions<Msg>>, options)
  const getStyles = createStyles<"card", typeof props>({
    name: "RadioCard",
    classes: RadioCardClasses,
    props,
    rootSelector: "card",
    varsResolver: (_, p) => ({ card: { "--card-radius": getRadius(p.radius) } })
  })
  const checked = props.checked === true
  let root = applyBox(h.button, inlineUnstyledButtonStyles(props.theme, props.unstyled, getStyles("card")), {
    theme: props.theme,
    box: props,
    mod: [{ "with-border": props.withBorder, checked }, props.mod],
    attrs: { type: "button", role: "radio", "aria-checked": String(checked), name: props.name }
  }).disabled(props.disabled === true)
  if (props.name) {
    root = root.onMount(NavigateRadioCards({ name: props.name, ...(props.dir ? { dir: props.dir } : {}) }))
  }
  const onChange = props.onChange
  return props.disabled || onChange === undefined ? root : root.on("click", () => onChange(true))
}
