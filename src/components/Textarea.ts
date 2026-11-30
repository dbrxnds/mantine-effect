/**
 * Textarea — Mantine `Textarea` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Textarea` (and its `Autosize`):
 * `InputBase` with a `<textarea>`, `multiline`, `--input-resize` and an
 * optional bottom section. Same DOM, classes, ids, ARIA wiring and CSS
 * variables (see `Input.ts`).
 *
 *   Textarea(h, { label: "Bio", value: model.bio, onChange: (bio) => Msg.UpdatedBio({ bio }), autosize: true, minRows: 2 })
 *
 * `autosize` grows the textarea with its text, between `minRows` and
 * `maxRows`, as Mantine's: the `AutosizeTextarea` mount measures the text
 * with a hidden copy of the textarea whenever the value, the placeholder,
 * the width, the window size or the loaded fonts change, and writes the
 * height on the element (`height: …px !important`), as Mantine writes it.
 * A scene of a component that renders an autosized Textarea acknowledges it
 * with `expectMount(AutosizeTextarea({ ... }))`.
 *
 * Declared divergences: those of `Input.ts`.
 */
import { Component, Mount } from "@effect/ui"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import {
  bindField,
  type InputBaseOptions,
  type InputSectionProps,
  renderInputBase,
  textFieldAttrs,
  useInputProps
} from "./Input.ts"

export type { InputBaseSelector as TextareaSelector } from "./Input.ts"

export interface TextareaOptions<Msg> extends Omit<InputBaseOptions<Msg>, "component" | "type" | "children"> {
  /** CSS `resize` of the textarea, Mantine's `--input-resize`. */
  readonly resize?: "none" | "vertical" | "both" | "horizontal" | (string & {}) | undefined
  readonly rows?: number | undefined
  /** Grows the textarea with its content. */
  readonly autosize?: boolean | undefined
  /** With `autosize`: the fewest rows shown. */
  readonly minRows?: number | undefined
  /** With `autosize`: the most rows shown before it scrolls. */
  readonly maxRows?: number | undefined
  /** Content under the textarea, inside the input's border. */
  readonly bottomSection?: View.Input<Msg> | undefined
  readonly bottomSectionProps?: InputSectionProps | undefined
  /** Mantine's `__staticSelector` (JsonInput renders a Textarea). */
  readonly staticSelector?: string | undefined
  /** Applies a headless part to the `<textarea>` (JsonInput's focus tracking). */
  readonly fieldPart?: ((field: any) => any) | undefined
}

const SIZING_STYLE_KEYS = [
  "borderBottomWidth",
  "borderLeftWidth",
  "borderRightWidth",
  "borderTopWidth",
  "boxSizing",
  "fontFamily",
  "fontSize",
  "fontStyle",
  "fontWeight",
  "letterSpacing",
  "lineHeight",
  "paddingBottom",
  "paddingLeft",
  "paddingRight",
  "paddingTop",
  "tabSize",
  "textIndent",
  "textRendering",
  "textTransform",
  "width",
  "wordBreak",
  "wordSpacing",
  "scrollbarGutter"
] as const

const HIDDEN_TEXTAREA_STYLE: Readonly<Record<string, string>> = {
  "min-height": "0",
  "max-height": "none",
  height: "0",
  visibility: "hidden",
  overflow: "hidden",
  position: "absolute",
  "z-index": "-1000",
  top: "0",
  right: "0",
  display: "block"
}

interface SizingData {
  readonly sizingStyle: Record<string, string>
  readonly paddingSize: number
  readonly borderSize: number
}

const forceHiddenStyles = (node: HTMLElement) => {
  for (const key of Object.keys(HIDDEN_TEXTAREA_STYLE)) {
    node.style.setProperty(key, HIDDEN_TEXTAREA_STYLE[key]!, "important")
  }
}

const getSizingData = (node: HTMLTextAreaElement): SizingData | null => {
  const style = node.ownerDocument.defaultView?.getComputedStyle(node)
  if (style === undefined || style === null) return null
  const sizingStyle: Record<string, string> = {}
  for (const key of SIZING_STYLE_KEYS) sizingStyle[key] = (style as unknown as Record<string, string>)[key] ?? ""
  if (sizingStyle.boxSizing === "") return null
  return {
    sizingStyle,
    paddingSize: parseFloat(sizingStyle.paddingBottom!) + parseFloat(sizingStyle.paddingTop!),
    borderSize: parseFloat(sizingStyle.borderBottomWidth!) + parseFloat(sizingStyle.borderTopWidth!)
  }
}

let hiddenTextarea: HTMLTextAreaElement | null = null

/** Mantine's `calculateNodeHeight`: the height the text needs, within the rows. */
const calculateNodeHeight = (
  document: Document,
  sizing: SizingData,
  value: string,
  minRows = 1,
  maxRows = Infinity
): number => {
  if (hiddenTextarea === null || hiddenTextarea.ownerDocument !== document) {
    hiddenTextarea = document.createElement("textarea")
    hiddenTextarea.setAttribute("tabindex", "-1")
    hiddenTextarea.setAttribute("aria-hidden", "true")
    hiddenTextarea.setAttribute("aria-label", "autosize measurement")
    forceHiddenStyles(hiddenTextarea)
  }
  const hidden = hiddenTextarea
  if (hidden.parentNode === null) document.body.appendChild(hidden)
  const { paddingSize, borderSize, sizingStyle } = sizing
  for (const key of Object.keys(sizingStyle)) (hidden.style as unknown as Record<string, string>)[key] = sizingStyle[key]!
  forceHiddenStyles(hidden)
  const borderBox = sizingStyle.boxSizing === "border-box"
  hidden.value = value
  let height = borderBox ? hidden.scrollHeight + borderSize : hidden.scrollHeight - paddingSize
  hidden.value = "x"
  const rowHeight = hidden.scrollHeight - paddingSize
  let minHeight = rowHeight * minRows
  if (borderBox) minHeight = minHeight + paddingSize + borderSize
  height = Math.max(minHeight, height)
  let maxHeight = rowHeight * maxRows
  if (borderBox) maxHeight = maxHeight + paddingSize + borderSize
  return Math.min(maxHeight, height)
}

/**
 * Grows a textarea with its text, as Mantine's `TextareaAutosize`: measures
 * on every change of its args (the value and the rows), on a window resize,
 * a width change and when fonts finish loading, and writes the height.
 */
export const AutosizeTextarea = Mount.make(
  "AutosizeTextarea",
  {
    args: {
      value: Schema.String,
      placeholder: Schema.String,
      minRows: Schema.optional(Schema.Number),
      maxRows: Schema.optional(Schema.Number)
    }
  },
  (node: HTMLTextAreaElement, args, changes) =>
    Effect.gen(function*() {
      const document = node.ownerDocument
      const view = document.defaultView
      let current = args
      let height = 0
      let width = node.offsetWidth
      let frame = 0
      const resize = () => {
        const sizing = getSizingData(node)
        if (sizing === null) return
        const next = calculateNodeHeight(
          document,
          sizing,
          node.value || node.placeholder || "x",
          current.minRows,
          current.maxRows
        )
        if (next !== height) {
          height = next
          node.style.setProperty("height", `${next}px`, "important")
        }
      }
      const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
        if (node.offsetWidth !== width) {
          width = node.offsetWidth
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(resize)
        }
      })
      const fonts = (document as Document & { readonly fonts?: EventTarget }).fonts
      view?.addEventListener("resize", resize)
      fonts?.addEventListener("loadingdone", resize)
      observer?.observe(node)
      // `changes` starts with the current args.
      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          current = next
          resize()
        })).pipe(
          Effect.andThen(Effect.never),
          Effect.ensuring(Effect.sync(() => {
            view?.removeEventListener("resize", resize)
            fonts?.removeEventListener("loadingdone", resize)
            observer?.disconnect()
            if (frame !== 0) cancelAnimationFrame(frame)
          }))
        )
      return Component.noop
    })
)

export const Textarea = <Msg>(h: Html.H<Msg>, options: TextareaOptions<Msg> = {}) => {
  const props = useInputProps(
    "InputBase",
    { withAria: true, size: "sm" } as Partial<TextareaOptions<Msg>>,
    useInputProps("Textarea", null, options)
  )
  const autosize = props.autosize === true
  const rows = props.rows ?? (autosize ? props.minRows : undefined)
  let field = bindField(h.textarea, props)
  if (props.fieldPart !== undefined) field = props.fieldPart(field)
  if (autosize) {
    field = field.onMount(AutosizeTextarea({
      value: props.value ?? "",
      placeholder: props.placeholder ?? "",
      ...(props.minRows === undefined ? {} : { minRows: props.minRows }),
      ...(props.maxRows === undefined ? {} : { maxRows: props.maxRows })
    }))
  }
  return renderInputBase(h, field, { ...props, multiline: true }, {
    staticSelector: props.staticSelector || "Textarea",
    fieldAttrs: {
      ...textFieldAttrs(props),
      rows: rows === undefined ? undefined : String(rows),
      "data-no-overflow": autosize && props.maxRows === undefined ? "true" : undefined
    },
    frame: { multiline: true },
    fieldStyle: { "--input-resize": props.resize },
    bottomSection: props.bottomSection,
    bottomSectionProps: props.bottomSectionProps
  }).root
}
