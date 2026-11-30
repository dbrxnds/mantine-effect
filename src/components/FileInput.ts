/**
 * FileInput — Mantine `FileInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/FileInput` (Mantine 9) and the
 * `FileButton` it renders: a hidden `<input type="file">`, then `InputBase`
 * with a `<button>` field that shows the chosen files' names (or
 * `Input.Placeholder`), and an optional clear button. Same DOM, classes, ids,
 * ARIA wiring and CSS variables (see `Input.ts`).
 *
 * The value is controlled: `value` is what the caller keeps of the chosen
 * files, anything with a `name` (a `File`, or plain data such as
 * `{ name, size }` so the Model stays encodable), one or `null`, or a list
 * with `multiple`. `onChange` gets the chosen `File` (or `null`), or a
 * `File[]` with `multiple`; the clear button sends `null` (or `[]`).
 *
 *   FileInput(h, { label: "Resume", accept: "application/pdf", clearable: true,
 *     value: model.resume, onChange: (file) => Msg.ChoseResume({ file }) })
 *
 * Returns `[fileInput, root]`, Mantine's fragment.
 *
 * Opening the picker needs the DOM: the button carries the
 * `OpenFileInputPicker` mount, which clicks the hidden input when the button
 * is clicked (Mantine's `inputRef.current.click()`), unless `readOnly` or
 * `disabled`, and empties it when the value becomes empty (Mantine's reset
 * effect). A scene of a component that renders a FileInput acknowledges it
 * with `expectMount(OpenFileInputPicker({ empty }))`.
 *
 * Declared divergences: State ownership (1): no `defaultValue`, `ref` or
 * `resetRef` (the input empties itself when the value is empty). Those of
 * `Input.ts` too.
 */
import { Component, Mount, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"
import {
  type InputBaseOptions,
  type InputClearSectionMode,
  InputPlaceholder,
  type InputSize,
  renderInputBase,
  textFieldAttrs,
  useInputProps
} from "./Input.ts"

export type { InputBaseSelector as FileInputSelector } from "./Input.ts"

/** What the caller keeps of a chosen file: a `File`, or its plain facts. */
export interface FileInputFile {
  readonly name: string
}

export type FileInputValue<Multiple extends boolean> = Multiple extends true ? ReadonlyArray<FileInputFile>
  : FileInputFile | null

export type FileInputPayload<Multiple extends boolean> = Multiple extends true ? Array<File> : File | null

export interface FileInputOptions<Msg, Multiple extends boolean = false> extends
  Omit<
    InputBaseOptions<Msg>,
    "value" | "onChange" | "type" | "children" | "placeholder" | "autoComplete" | "inputMode" | "maxLength" | "minLength"
  >
{
  readonly value?: FileInputValue<Multiple> | undefined
  /** Gets the chosen `File` (or `null`), or a `File[]` with `multiple`. */
  readonly onChange?: ((payload: FileInputPayload<Multiple>) => NoInfer<Msg> | undefined) | undefined
  readonly multiple?: Multiple | undefined
  /** File types, as the input's `accept`: `"image/png,image/jpeg"`. */
  readonly accept?: string | undefined
  /** The file input's `form`. */
  readonly form?: string | undefined
  /** The file input's `capture`. */
  readonly capture?: boolean | "user" | "environment" | undefined
  /** Extra attributes on the file input. */
  readonly fileInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** Shown when no file is chosen. */
  readonly placeholder?: View.Input<Msg> | undefined
  /** Draws the value; default: the names, comma-separated, on one line. */
  readonly valueComponent?: ((value: FileInputValue<Multiple>) => View.Input<Msg>) | undefined
  /** Shows a clear button while files are chosen. */
  readonly clearable?: boolean | undefined
  /** Default `"both"`. */
  readonly clearSectionMode?: InputClearSectionMode | undefined
  readonly clearButtonProps?: Omit<CloseButtonOptions<Msg>, "onPress"> | undefined
}

/**
 * Clicks the file input before the FileInput's root when the button is
 * clicked, as Mantine's `FileButton`, and empties it when the value becomes
 * empty, as Mantine's reset effect.
 */
export const OpenFileInputPicker = Mount.make(
  "OpenFileInputPicker",
  { args: { empty: Schema.Boolean } },
  (node: HTMLElement, _args, changes) =>
    Effect.gen(function*() {
      const fileInput = (): HTMLInputElement | undefined => {
        let element: Element | null = node
        while (element !== null) {
          const previous: Element | null = element.previousElementSibling
          if (previous !== null && previous.localName === "input" && (previous as HTMLInputElement).type === "file") {
            return previous as HTMLInputElement
          }
          element = element.parentElement
        }
        return undefined
      }
      const open = () => fileInput()?.click()
      node.addEventListener("click", open)
      yield* Stream.runForEach(changes, ({ empty }) =>
        Effect.sync(() => {
          const input = fileInput()
          if (empty && input !== undefined) input.value = ""
        })).pipe(
          Effect.andThen(Effect.never),
          Effect.ensuring(Effect.sync(() => node.removeEventListener("click", open)))
        )
      return Component.noop
    })
)

const DefaultValue = <Msg>(h: Html.H<Msg>, value: FileInputValue<boolean>) =>
  h.div
    .style({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })
    .children(Array.isArray(value) ? value.map((file) => file.name).join(", ") : (value as FileInputFile | null)?.name ?? "")

export const FileInput = <Msg, Multiple extends boolean = false>(
  h: Html.H<Msg>,
  options: FileInputOptions<Msg, Multiple> = {}
) => {
  const props = useInputProps("FileInput", { size: "sm" } as Partial<FileInputOptions<Msg, Multiple>>, options)
  const multiple = props.multiple === true
  const value = (props.value ?? (multiple ? [] : null)) as FileInputValue<Multiple>
  const hasValue = Array.isArray(value) ? value.length !== 0 : value !== null
  const onChange = props.onChange
  const capture = props.capture === true ? "" : props.capture === false ? undefined : props.capture
  const fileInput = h.input
    .attrs({
      type: "file",
      accept: props.accept,
      multiple: multiple ? "" : undefined,
      name: props.name,
      form: props.form,
      capture,
      ...props.fileInputProps
    })
    .style({ display: "none" })
  const boundInput = onChange === undefined
    ? fileInput
    : fileInput.on("change", ({ files }) =>
      onChange((multiple ? Array.from(files) : files[0] ?? null) as FileInputPayload<Multiple>))

  const clearButton = CloseButton(h, {
    ...props.clearButtonProps,
    variant: "subtle",
    size: props.size as InputSize as any,
    unstyled: props.unstyled,
    theme: props.theme,
    onPress: onChange?.((multiple ? [] : null) as FileInputPayload<Multiple>)
  })
  const content = !hasValue
    ? InputPlaceholder(h, {
      staticSelector: "FileInput",
      theme: props.theme,
      classNames: props.classNames as any,
      styles: props.styles as any,
      // Mantine doesn't pass `unstyled` to the placeholder.
      attributes: props.attributes as any
    }).children(props.placeholder)
    : props.valueComponent
    ? props.valueComponent(value)
    : DefaultValue(h, value as FileInputValue<boolean>)
  let button = h.button.children(content)
  if (!props.disabled && !props.readOnly) button = button.onMount(OpenFileInputPicker({ empty: !hasValue })) as any
  const base = props as InputBaseOptions<Msg> & { readonly theme: typeof props.theme }
  const { root } = renderInputBase(h, button, {
    ...base,
    value: undefined,
    onChange: undefined,
    placeholder: undefined,
    multiline: true,
    pointer: true
  }, {
    staticSelector: "FileInput",
    // Mantine's `__stylesApiProps` is FileInput's own props, without `multiline`.
    varsProps: base,
    fieldAttrs: { ...textFieldAttrs({ attrs: props.attrs, "aria-label": props["aria-label"] }), type: "button" },
    clear: {
      section: clearButton,
      clearable: props.clearable === true && hasValue && props.readOnly !== true,
      mode: props.clearSectionMode
    }
  })
  return [boundInput, root] as const
}
