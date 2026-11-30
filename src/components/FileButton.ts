/**
 * FileButton — Mantine `FileButton` on Effect UI.
 *
 * Upstream: `@mantine/core/components/FileButton`. Same DOM: a hidden
 * `<input type="file" style="display:none">` (with `accept`, `multiple`,
 * `name`, `form`, `capture` and `inputProps`), then what `children` draws.
 * Mantine's `children({ onClick })` becomes a closure that gets a `trigger`
 * part: apply it to the element whose click opens the picker, as Mantine's
 * `onClick`. The trigger part attaches the `OpenFilePicker` mount, which
 * clicks the hidden input when the trigger is clicked, as Mantine's
 * `inputRef.current.click()`; a disabled FileButton attaches nothing. The
 * input reports the chosen files through `onChange`: one `File` (or `null`),
 * or a `File[]` with `multiple`, as Mantine's.
 *
 *   FileButton(h, {
 *     accept: "image/png,image/jpeg",
 *     onChange: (file) => Msg.ChoseAvatar({ file }),
 *     children: (fileButton) => Button(h, { component: fileButton.trigger(h.button) }).children("Upload image")
 *   })
 *
 * The trigger must be the element the closure returns (the input's next
 * sibling), and takes no other mount. The input keeps the chosen files, so a
 * form with the input's `name` submits them, and choosing the same file
 * again sends no `change`, as in Mantine; change `resetKey` to empty it
 * (Mantine's `resetRef`).
 *
 * Declared divergences:
 * - State ownership (rule 1): `resetRef` (a React ref Mantine assigns a
 *   reset function to) is `resetKey`: a new value renders a new, empty
 *   input.
 */
import type { View } from "@effect/ui"
import { Mount } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Stream } from "effect"

/** What `onChange` gets: a `File[]` with `multiple`, else a `File` or `null`. */
export type FileButtonPayload<Multiple extends boolean> = Multiple extends true ? Array<File> : File | null

export interface FileButtonParts {
  /** Makes `element`'s click open the file picker, as Mantine's `onClick`. */
  readonly trigger: <B extends View.PartTarget<string>>(element: B) => B
}

/** One node, as the closure draws: the trigger, or something holding it. */
export type FileButtonChild<Msg> = View.Content<Msg, any> | string | false | null | undefined

export interface FileButtonOptions<Msg, Multiple extends boolean = false, C extends FileButtonChild<Msg> = FileButtonChild<Msg>> {
  /** Called with the chosen files; return the message to send. */
  readonly onChange: (payload: FileButtonPayload<Multiple>) => NoInfer<Msg> | undefined
  /** Draws the trigger, as Mantine's `children({ onClick })`. */
  readonly children: (fileButton: FileButtonParts) => C
  /** Several files. */
  readonly multiple?: Multiple | undefined
  /** File types, as the input's `accept`: `"image/png,image/jpeg"`. */
  readonly accept?: string | undefined
  /** The input's `name`, for a form. */
  readonly name?: string | undefined
  /** The input's `form`. */
  readonly form?: string | undefined
  /** The input's `capture`: `true`, `"user"` or `"environment"`. */
  readonly capture?: boolean | "user" | "environment" | undefined
  /** The trigger opens nothing. */
  readonly disabled?: boolean | undefined
  /** Extra attributes on the input. */
  readonly inputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** A new value empties the input (Mantine's `resetRef`). */
  readonly resetKey?: string | number | undefined
}

/**
 * Clicks the file input just before the element when the element is
 * clicked, for as long as the element lives. Sends nothing.
 */
export const OpenFilePicker = Mount.makeStream(
  "OpenFilePicker",
  {},
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const open = () => {
            const input = node.previousElementSibling
            if (input !== null && input.localName === "input" && (input as HTMLInputElement).type === "file") {
              ;(input as HTMLInputElement).click()
            }
          }
          node.addEventListener("click", open)
          return open
        }),
        (open) => Effect.sync(() => node.removeEventListener("click", open))
      )
    )
)

export const FileButton = <Msg, C extends FileButtonChild<Msg>, Multiple extends boolean = false>(
  h: Html.H<Msg>,
  options: FileButtonOptions<Msg, Multiple, C>
) => {
  const multiple = options.multiple === true
  const capture = options.capture === true ? "" : options.capture === false ? undefined : options.capture
  const input = h.input
    .attrs({
      type: "file",
      accept: options.accept,
      multiple: multiple ? "" : undefined,
      name: options.name,
      form: options.form,
      capture,
      ...options.inputProps
    })
    .style({ display: "none" })
    .on("change", ({ files }) =>
      options.onChange((multiple ? Array.from(files) : files[0] ?? null) as FileButtonPayload<Multiple>))
  const trigger = <B extends View.PartTarget<string>>(element: B): B =>
    options.disabled === true ? element : (element as any).onMount(OpenFilePicker())
  return [
    options.resetKey === undefined ? input : input.key(String(options.resetKey)),
    options.children({ trigger })
  ] as const
}
