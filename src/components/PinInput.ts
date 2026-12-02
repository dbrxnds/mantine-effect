/**
 * PinInput — Mantine `PinInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/PinInput` (Mantine 9). Same DOM (a
 * `Group` of `Input` cells, then `<input type="hidden">` with the whole
 * value), classes, data attributes, ids and CSS variables, so Mantine's CSS
 * styles it unchanged. Each cell is drawn with `renderInputFrame` from
 * `Input.ts`.
 *
 * The value is controlled: `value` is the whole code, and each edit sends
 * `onChange(code, { completed })` with Mantine's rules: a cell takes one
 * character that matches `type`, typing into a filled cell replaces it, a
 * pasted or autofilled code fills the cells when it all matches, Delete
 * clears a cell, and Backspace clears it too. `completed` is true for the
 * edit that fills the last empty cell: Mantine's `onComplete`.
 *
 *   PinInput(h, { length: 6, type: "number", value: model.code,
 *     onChange: (code, { completed }) => completed ? Msg.CompletedCode({ code }) : Msg.UpdatedCode({ code }) })
 *
 * Returns `[group, hiddenInput]`, Mantine's fragment: the group is the
 * root, so root classes and style go through the options.
 *
 * What needs the DOM is the `ManagePinFocus` mount on the group, as
 * Mantine's handlers: it selects a cell's text on focus, clears the
 * placeholder of the focused cell, and with `inputMode: "numeric"` cancels
 * keys that aren't digits; with `manageFocus` (default) it also focuses the
 * next cell after a valid character, an autofill or a paste, moves with the
 * arrows, Shift+Tab and Space, and goes back on Backspace. A scene of a component that renders a
 * PinInput acknowledges it with `expectMount(ManagePinFocus({ ... }))`.
 *
 * Ids: the group takes `id`, else `h.id("mantine-PinInput", name)`; the cells
 * are `<id>-1` … `<id>-<length>`.
 *
 * Declared divergences:
 * - State ownership (1): no `defaultValue`, `ref` or `rootRef`; one edit
 *   sends one message, so `onComplete` is `onChange`'s `completed`. It's
 *   true for the edit that turns an incomplete code complete; Mantine's ref
 *   also fires `onComplete` on the first edit of a code that came in
 *   complete (typing over a cell of a prefilled code), which it never saw
 *   incomplete.
 * - Composition (2): the return is a pair (Mantine's fragment), not one
 *   builder.
 */
import { Component, Mount } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { GroupClasses, PinInputClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSize, getSpacing, type MantineRadius, type MantineSize, type MantineSpacing } from "../core/units.ts"
import type { View } from "@effect/ui"
import { type InputSelector, renderInputFrame } from "./Input.ts"

export type PinInputSelector = "root" | "pinInput" | InputSelector

export interface PinInputChangeDetails {
  /** This edit filled the last empty cell (Mantine's `onComplete`). */
  readonly completed: boolean
}

export interface PinInputOptions<Msg> extends BoxProps, StylesApiProps<PinInputSelector>, ThemeProps {
  /** The whole code. */
  readonly value?: string | undefined
  /** Maps the new code to the caller's message. */
  readonly onChange?: ((value: string, details: PinInputChangeDetails) => NoInfer<Msg> | undefined) | undefined
  readonly id?: string | undefined
  /** The hidden input's `name`. */
  readonly name?: string | undefined
  /** The hidden input's `form`. */
  readonly form?: string | undefined
  /** Cells. Default `4`. */
  readonly length?: number | undefined
  /** What a cell accepts. Default `"alphanumeric"`. */
  readonly type?: "alphanumeric" | "number" | RegExp | undefined
  /** `type="password"` cells. */
  readonly mask?: boolean | undefined
  /** Default `"○"`. */
  readonly placeholder?: string | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Gap between cells. Default `"sm"`. */
  readonly gap?: MantineSpacing | undefined
  readonly radius?: MantineRadius | undefined
  readonly error?: boolean | undefined
  readonly success?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  /** `autocomplete="one-time-code"`. Default `true`. */
  readonly oneTimeCode?: boolean | undefined
  /** Moves focus between cells (the `ManagePinFocus` mount). Default `true`. */
  readonly manageFocus?: boolean | undefined
  /** Focuses the first cell when the page loads. */
  readonly autoFocus?: boolean | undefined
  /** Each cell's `type` attribute, overriding the one `type` and `mask` give. */
  readonly inputType?: string | undefined
  readonly inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search" | undefined
  /** Each cell's `aria-label`. Default `"PinInput"`. */
  readonly ariaLabel?: string | undefined
  readonly variant?: string | undefined
  /** Extra attributes on each cell, by index. */
  readonly getInputProps?: ((index: number) => Readonly<Record<string, string | undefined>>) | undefined
  /** Extra attributes on the hidden input. */
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** Group's `grow`: cells take equal space. */
  readonly grow?: boolean | undefined
  /** Group's `preventGrowOverflow`. Default `true`. */
  readonly preventGrowOverflow?: boolean | undefined
  /** Group's `justify`. */
  readonly justify?: string | undefined
  /** Group's `align`. */
  readonly align?: string | undefined
}

const defaultProps = {
  gap: "sm",
  length: 4,
  manageFocus: true,
  oneTimeCode: true,
  placeholder: "○",
  type: "alphanumeric",
  ariaLabel: "PinInput",
  size: "sm"
} as const

const patterns = {
  number: { source: "^[0-9]+$", flags: "" },
  alphanumeric: { source: "^[a-zA-Z0-9]+$", flags: "i" }
} as const

/** Mantine's `createPinArray`. */
export const createPinArray = (length: number, value: string | undefined): Array<string> => {
  if (length < 1) return []
  const values = new Array<string>(length).fill("")
  if (value) {
    const split = value.trim().split("")
    for (let i = 0; i < Math.min(length, split.length); i += 1) {
      values[i] = split[i] === " " ? "" : split[i]!
    }
  }
  return values
}

/**
 * Moves focus between a PinInput's cells, as Mantine's handlers do. Its args
 * are what cells accept, as a RegExp source and flags, whether keys that
 * aren't digits are cancelled, whether the cells are read-only, and the
 * cells' placeholder, cleared on the focused cell.
 */
export const ManagePinFocus = Mount.make(
  "ManagePinFocus",
  {
    args: {
      pattern: Schema.String,
      flags: Schema.String,
      numeric: Schema.Boolean,
      readOnly: Schema.Boolean,
      placeholder: Schema.String,
      manageFocus: Schema.Boolean
    }
  },
  (node: HTMLElement, args, changes) =>
    Effect.gen(function*() {
      let current = args
      const re = () => new RegExp(current.pattern, current.flags)
      const cells = () => Array.from(node.querySelectorAll("input")) as Array<HTMLInputElement>
      const focusAt = (index: number) => {
        if (current.manageFocus) cells()[index]?.focus()
      }
      const onInput = (event: Event) => {
        const target = event.target as HTMLInputElement
        const list = cells()
        const index = list.indexOf(target)
        const value = target.value
        if (value.length > 2) {
          if (re().test(value)) {
            const filled = Math.min(value.length, list.length)
            if (filled < list.length) focusAt(filled)
          }
        } else if (value.length === 2) {
          if (re().test(value[value.length - 1]!)) focusAt(index + 1)
        } else if (value.length === 1 && re().test(value)) focusAt(index + 1)
      }
      const onKeyDown = (event: KeyboardEvent) => {
        const target = event.target as HTMLInputElement
        const { key, shiftKey, ctrlKey, metaKey } = event
        if (current.numeric) {
          const allowed = ["Backspace", "Tab", "Control", "Delete", "ArrowLeft", "ArrowRight"].includes(key) ||
            ctrlKey || metaKey || !Number.isNaN(Number(key))
          if (!allowed) {
            event.preventDefault()
            return
          }
        }
        const list = cells()
        const index = list.indexOf(target)
        switch (key) {
          case "ArrowLeft":
            event.preventDefault()
            focusAt(index - 1)
            break
          case "ArrowRight":
            event.preventDefault()
            focusAt(index + 1)
            break
          case "Tab":
            if (shiftKey && index > 0 && current.manageFocus) {
              event.preventDefault()
              focusAt(index - 1)
            }
            break
          case " ":
            event.preventDefault()
            focusAt(index + 1)
            break
          case "Delete":
            event.preventDefault()
            break
          case "Backspace":
            if (current.readOnly) event.preventDefault()
            else if (target.value === "") {
              event.preventDefault()
              focusAt(index - 1)
            } else if (index < list.length - 1) {
              event.preventDefault()
              focusAt(index - 1)
            }
            break
          default:
            if (target.value.length > 0 && key === target.value) {
              event.preventDefault()
              focusAt(index + 1)
            }
        }
      }
      const onFocusIn = (event: FocusEvent) => {
        const target = event.target as HTMLInputElement
        target.select()
        target.placeholder = ""
      }
      const onFocusOut = (event: FocusEvent) => {
        ;(event.target as HTMLInputElement).placeholder = current.placeholder
      }
      const onPaste = (event: ClipboardEvent) => {
        if (current.readOnly) return
        const text = event.clipboardData?.getData("text/plain").replace(/[\n\r\s]+/g, "") ?? ""
        if (!re().test(text.trim())) return
        const list = cells()
        const filled = createPinArray(list.length, text).filter((char) => char !== "").length
        focusAt(filled >= list.length ? list.length - 1 : filled)
      }
      node.addEventListener("input", onInput)
      node.addEventListener("keydown", onKeyDown)
      node.addEventListener("focusin", onFocusIn)
      node.addEventListener("focusout", onFocusOut)
      node.addEventListener("paste", onPaste)
      // `changes` starts with the current args.
      yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(
        Effect.andThen(Effect.never),
        Effect.ensuring(Effect.sync(() => {
          node.removeEventListener("input", onInput)
          node.removeEventListener("keydown", onKeyDown)
          node.removeEventListener("focusin", onFocusIn)
          node.removeEventListener("focusout", onFocusOut)
          node.removeEventListener("paste", onPaste)
        }))
      )
      return Component.noop
    })
)

export const pinInputVars = (_: unknown, { size }: { readonly size?: unknown }) => ({
  root: { "--pin-input-size": getSize(size ?? "sm", "pin-input-size") }
})

export const PinInput = <Msg>(h: Html.H<Msg>, options: PinInputOptions<Msg> = {}) => {
  const props = useProps("PinInput", defaultProps as Partial<PinInputOptions<Msg>>, useProps("Input", null, options))
  const { theme, disabled, readOnly } = props
  const length = props.length ?? 4
  const getStyles = createStyles<PinInputSelector, typeof props>({
    name: "PinInput",
    classes: PinInputClasses,
    props,
    varsResolver: pinInputVars
  })
  const id = props.id ?? h.id("mantine-PinInput", props.name)
  const values = createPinArray(length, props.value)
  const code = values.join("").trim()
  const type = props.type ?? "alphanumeric"
  const pattern = type instanceof RegExp ? { source: type.source, flags: type.flags } : patterns[type]
  const re = new RegExp(pattern.source, pattern.flags)
  const onChange = props.onChange
  const interactive = !disabled && !readOnly && onChange !== undefined
  const send = (next: ReadonlyArray<string>) => {
    const value = next.join("").trim()
    return onChange?.(value, { completed: value.length === length && code.length < length })
  }
  const setAt = (index: number, char: string) => send(values.map((v, i) => i === index ? char : v))

  const cells = values.map((char, index) => {
    const cell = getStyles("pinInput", { style: { "--input-padding": "0", "--input-text-align": "center" } })
    let field = h.input.value(char)
    if (interactive) {
      field = field
        .on("input", ({ value }) => {
          if (value.length > 2) return re.test(value) ? send(createPinArray(length, value)) : undefined
          if (value.length === 2) {
            const next = value[value.length - 1]!
            return re.test(next) ? setAt(index, next) : undefined
          }
          return setAt(index, value.length === 1 && re.test(value) ? value : "")
        })
        .on("keydown", ({ key }) =>
          key === "Delete" || (key === "Backspace" && char !== "") ? setAt(index, "") : undefined
        )
        .on("paste", ({ text }) => {
          const pasted = text.replace(/[\n\r\s]+/g, "")
          return re.test(pasted.trim()) ? send(createPinArray(length, pasted)) : undefined
        }, { preventDefault: "always" })
    }
    return renderInputFrame(h, field, {
      theme,
      size: props.size,
      radius: props.radius,
      error: props.error,
      success: props.success,
      disabled,
      variant: props.variant ?? "default",
      leftSectionPointerEvents: "none",
      rightSectionPointerEvents: "none",
      classNames: props.classNames,
      styles: props.styles,
      unstyled: props.unstyled,
      attributes: props.attributes,
      className: cell.className,
      style: cell.style as Html.Style
    }, {
      staticSelector: "PinInput",
      box: true,
      fieldAttrs: {
        id: `${id}-${index + 1}`,
        inputmode: props.inputMode || (type === "number" ? "numeric" : "text"),
        type: props.inputType || (props.mask ? "password" : type === "number" ? "tel" : "text"),
        autocomplete: props.oneTimeCode ? "one-time-code" : "off",
        placeholder: props.placeholder,
        autofocus: props.autoFocus && index === 0 ? "" : undefined,
        "aria-label": props.ariaLabel,
        readonly: readOnly ? "" : undefined,
        ...props.getInputProps?.(index)
      }
    })
  })

  // PinInput renders Mantine's Group with its root class and style.
  const root = getStyles("root")
  const gap = getSpacing(props.gap ?? "md")
  const grow = props.grow === true
  const preventGrowOverflow = props.preventGrowOverflow !== false
  const groupStyles = createStyles<"root", typeof props>({
    name: "Group",
    classes: GroupClasses,
    props: { ...props, className: root.className, style: root.style as Html.Style, classNames: undefined, styles: undefined },
    varsResolver: () => ({
      root: {
        "--group-child-width": grow && preventGrowOverflow
          ? `calc(${100 / length}% - (${gap} - ${gap} / ${length}))`
          : undefined,
        "--group-gap": gap,
        "--group-align": props.align ?? "center",
        "--group-justify": props.justify ?? "flex-start",
        "--group-wrap": "nowrap"
      }
    })
  })
  let group = applyBox(h.div, groupStyles("root"), {
    variant: props.variant,
    size: props.size as string | number | undefined,
    theme,
    box: { ...props, className: undefined, style: undefined },
    mod: [{ grow }, props.mod],
    attrs: { role: "group", id, dir: "ltr" }
  }).children(...(cells as Array<View.Input<Msg>>))
  if (!disabled) {
    group = group.onMount(ManagePinFocus({
      manageFocus: props.manageFocus !== false,
      pattern: pattern.source,
      flags: pattern.flags,
      numeric: props.inputMode === "numeric",
      readOnly: readOnly === true,
      placeholder: props.placeholder ?? ""
    }))
  }
  const hidden = h.input.attrs({ type: "hidden", name: props.name, form: props.form, ...props.hiddenInputProps }).value(code)
  return [group, hidden] as const
}
