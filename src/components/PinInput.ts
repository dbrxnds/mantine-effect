/**
 * PinInput — Mantine `PinInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/PinInput`. Same DOM (a `Group` of
 * `Input` cells, then `<input type="hidden">` with the whole value), classes,
 * data attributes, ids and CSS variables, so Mantine's CSS styles it
 * unchanged. Each cell is drawn with `renderInputFrame` from `Input.ts`.
 *
 * The value is controlled: `value` is the whole code, and each edit sends
 * `onChange(code)` with Mantine's rules: a cell takes one character that
 * matches `type`, typing into a filled cell replaces it, a pasted or
 * autofilled code fills every cell when it all matches, Delete clears a
 * cell, and Backspace clears it too.
 *
 *   PinInput(h, { length: 6, type: "number", value: model.code, onChange: (code) => Msg.UpdatedCode({ code }) })
 *
 * Returns `[group, hiddenInput]`, Mantine's fragment: the group is the
 * root, so root classes and style go through the options.
 *
 * Moving focus between cells needs the DOM, so with `manageFocus` (default)
 * the group carries the `ManagePinFocus` mount: it focuses the next cell
 * after a valid character, moves with the arrows, Tab and Space as Mantine's
 * key handler does, goes back on Backspace, selects a cell's text on focus,
 * and with `inputMode: "numeric"` cancels keys that aren't digits. A scene
 * of a component that renders a PinInput acknowledges it with
 * `expectMount(ManagePinFocus({ ... }))`.
 *
 * Ids: the group takes `id`, else `h.id("mantine-PinInput", name)`; the cells
 * are `<id>-1` … `<id>-<length>`.
 *
 * Declared divergences: the focused cell keeps its placeholder (Mantine
 * clears it while focused, which needs focus state); no `onComplete` (one
 * edit sends one message: compare the code's length in `update`); no
 * `getInputProps`, `hiddenInputProps`, `rootRef` or `autoFocus`; the return
 * is a pair, not one builder; Group's `grow` isn't offered.
 */
import { Component, Mount } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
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
import { type InputSelector, renderInputFrame } from "./Input.ts"

export type PinInputSelector = "root" | "pinInput" | InputSelector

export interface PinInputOptions<Msg> extends BoxProps, StylesApiProps<PinInputSelector>, ThemeProps {
  /** The whole code. */
  readonly value?: string | undefined
  /** Maps the new code to the caller's message. */
  readonly onChange?: ((value: string) => Msg | undefined) | undefined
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
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  /** `autocomplete="one-time-code"`. Default `true`. */
  readonly oneTimeCode?: boolean | undefined
  /** Moves focus between cells (the `ManagePinFocus` mount). Default `true`. */
  readonly manageFocus?: boolean | undefined
  /** Each cell's `type` attribute, overriding the one `type` and `mask` give. */
  readonly inputType?: string | undefined
  readonly inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search" | undefined
  /** Each cell's `aria-label`. Default `"PinInput"`. */
  readonly ariaLabel?: string | undefined
  readonly variant?: string | undefined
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
 * are what cells accept, as a RegExp source and flags, and whether keys that
 * aren't digits are cancelled.
 */
export const ManagePinFocus = Mount.make(
  "ManagePinFocus",
  { args: { pattern: Schema.String, flags: Schema.String, numeric: Schema.Boolean } },
  (node: HTMLElement, args) => {
    const re = new RegExp(args.pattern, args.flags)
    const cells = () => Array.from(node.querySelectorAll("input")) as Array<HTMLInputElement>
    const move = (from: HTMLInputElement, by: -1 | 1, event?: Event) => {
      const list = cells()
      const next = list[list.indexOf(from) + by]
      if (next !== undefined) {
        event?.preventDefault()
        next.focus()
      }
    }
    const onInput = (event: Event) => {
      const target = event.target as HTMLInputElement
      const value = target.value
      const char = value.length === 2 ? value[1]! : value
      if (char.length < 2 && re.test(char)) move(target, 1)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLInputElement
      const { key, shiftKey, ctrlKey, metaKey } = event
      if (args.numeric) {
        const allowed = key === "Backspace" || key === "Tab" || key === "Control" || key === "Delete" ||
          ((ctrlKey || metaKey) && key === "v") || !Number.isNaN(Number(key))
        if (!allowed) event.preventDefault()
      }
      const list = cells()
      const index = list.indexOf(target)
      if (key === "ArrowLeft" || (shiftKey && key === "Tab")) move(target, -1, event)
      else if (key === "ArrowRight" || key === "Tab" || key === " ") move(target, 1, event)
      else if (key === "Backspace") {
        if (index > 0 && (index !== list.length - 1 || target.value === "")) move(target, -1, event)
      } else if (target.value.length > 0 && key === target.value) move(target, 1, event)
    }
    const onFocus = (event: FocusEvent) => (event.target as HTMLInputElement).select()
    const onPaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData("text/plain").replace(/[\n\r\s]+/g, "") ?? ""
      if (!re.test(text.trim())) return
      const list = cells()
      list[Math.min(text.length, list.length) - 1]?.focus()
    }
    return Effect.sync(() => {
      node.addEventListener("input", onInput)
      node.addEventListener("keydown", onKeyDown)
      node.addEventListener("focusin", onFocus)
      node.addEventListener("paste", onPaste)
    }).pipe(
      Effect.andThen(Effect.never),
      Effect.ensuring(Effect.sync(() => {
        node.removeEventListener("input", onInput)
        node.removeEventListener("keydown", onKeyDown)
        node.removeEventListener("focusin", onFocus)
        node.removeEventListener("paste", onPaste)
      })),
      Effect.as(Component.noop)
    )
  }
)

export const pinInputVars = (_: unknown, { size }: { readonly size?: unknown }) => ({
  root: { "--pin-input-size": getSize(size ?? "sm", "pin-input-size") }
})

export const PinInput = <Msg>(h: Html.H<Msg>, options: PinInputOptions<Msg> = {}) => {
  const props = useProps("PinInput", defaultProps as Partial<PinInputOptions<Msg>>, options)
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
  const send = (next: ReadonlyArray<string>) => onChange?.(next.join("").trim())
  const setAt = (index: number, char: string) => send(values.map((v, i) => i === index ? char : v))

  const cells = values.map((char, index) => {
    const cell = getStyles("pinInput", { style: { "--input-padding": "0", "--input-text-align": "center" } })
    let field = h.input.value(char)
    if (interactive) {
      field = field
        .on("input", ({ value }) => {
          const next = value.length === 2 ? value[1]! : value
          if (next.length < 2) return setAt(index, re.test(next) ? next : "")
          return re.test(value) ? send(createPinArray(length, value)) : undefined
        })
        .on("keydown", ({ key }) =>
          key === "Delete" || (key === "Backspace" && index !== 0) ? setAt(index, "") : undefined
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
        "aria-label": props.ariaLabel,
        readonly: readOnly ? "" : undefined
      }
    })
  })

  // PinInput renders Mantine's Group with its root class and style.
  const root = getStyles("root")
  const groupStyles = createStyles<"root", typeof props>({
    name: "Group",
    classes: GroupClasses,
    props: { ...props, className: root.className, style: root.style as Html.Style, classNames: undefined, styles: undefined },
    varsResolver: (_, p) => ({
      root: {
        "--group-gap": getSpacing(p.gap ?? "md"),
        "--group-align": "center",
        "--group-justify": "flex-start",
        "--group-wrap": "nowrap"
      }
    })
  })
  let group = applyBox(h.div, groupStyles("root"), {
    variant: props.variant,
    size: props.size as string | number | undefined,
    theme,
    box: { ...props, className: undefined, style: undefined },
    mod: props.mod,
    attrs: { role: "group", id, dir: "ltr" }
  }).children(...cells)
  if (props.manageFocus && !disabled && !readOnly) {
    group = group.onMount(ManagePinFocus({
      pattern: pattern.source,
      flags: pattern.flags,
      numeric: props.inputMode === "numeric"
    }))
  }
  const hidden = h.input.attrs({ type: "hidden", name: props.name, form: props.form }).value(code)
  return [group, hidden] as const
}
