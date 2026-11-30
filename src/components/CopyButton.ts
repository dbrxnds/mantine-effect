/**
 * CopyButton — Mantine `CopyButton` on Effect UI.
 *
 * Upstream: `@mantine/core/components/CopyButton` (with `useClipboard` from
 * `@mantine/hooks`). Mantine renders no markup of its own: its `children`
 * function gets `{ copied, copy }` and draws the control. Here that's a
 * headless component, the Effect UI form of a render prop: the consumer's
 * `view` closure gets `copied` and `copy`, a part for the element whose
 * click copies.
 *
 *   CopyButton(h, {
 *     props: { value: "https://mantine.dev" },
 *     view: (copyButton) =>
 *       Button(h, { color: copyButton.copied ? "teal" : "blue", component: copyButton.copy(h.button) })
 *         .children(copyButton.copied ? "Copied url" : "Copy url")
 *   })
 *
 * A click runs `WriteClipboard` (`navigator.clipboard.writeText`); once it
 * succeeds `copied` is `true` and `WaitBeforeReset` waits `timeout` ms
 * (1000 by default) before it's `false` again. A newer copy wins over an
 * older one still writing, and restarts the wait, as `useClipboard`'s copy
 * id and `clearTimeout` do. A failed write leaves `copied` `false`. The
 * component emits `Copied({ value })` after each successful write.
 *
 * Two CopyButtons under one parent need their own `key`.
 *
 * Declared divergences: none.
 */
import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Duration, Effect, Schema } from "effect"

export const CopyButtonProps = Schema.Struct({
  /** The text a click copies. */
  value: Schema.String,
  /** How long `copied` stays `true`, in ms. 1000 by default. */
  timeout: Schema.optional(Schema.Number)
})
export type CopyButtonProps = typeof CopyButtonProps.Type

export const CopyButtonModel = Schema.Struct({ copied: Schema.Boolean })
export type CopyButtonModel = typeof CopyButtonModel.Type

export const CopyButtonMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  SucceededWriteClipboard: { value: Schema.String },
  FailedWriteClipboard: {},
  CompletedWaitBeforeReset: {}
})
export type CopyButtonMessage = typeof CopyButtonMessage.Type

export const CopyButtonEvents = UiSchema.TaggedEnum({
  /** The value is on the clipboard. */
  Copied: { value: Schema.String }
})
export type CopyButtonEvents = typeof CopyButtonEvents.Type

/** Writes `value` to the clipboard (`navigator.clipboard.writeText`). */
export const WriteClipboard = Command.make(
  "WriteClipboard",
  { args: { value: Schema.String }, mode: "switch" },
  ({ value }) =>
    Effect.tryPromise(() => {
      const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard
      if (clipboard === undefined) throw new Error("navigator.clipboard is not supported")
      return clipboard.writeText(value)
    }).pipe(
      Effect.match({
        onSuccess: () => CopyButtonMessage.SucceededWriteClipboard({ value }),
        onFailure: () => CopyButtonMessage.FailedWriteClipboard()
      })
    )
)

/** Waits `timeout` ms before `copied` goes back to `false`. */
export const WaitBeforeReset = Command.make(
  "WaitBeforeReset",
  { args: { timeout: Schema.Number }, mode: "switch" },
  ({ timeout }) => Effect.as(Effect.sleep(Duration.millis(timeout)), CopyButtonMessage.CompletedWaitBeforeReset())
)

export const CopyButton = Html.component({
  name: "CopyButton",
  props: CopyButtonProps,
  model: CopyButtonModel,
  message: CopyButtonMessage,
  events: CopyButtonEvents,
  restore: false
}).make({
  init: () => ({ copied: false }),
  update: ($, message) =>
    CopyButtonMessage.match(message, {
      ClickedCopy: () => $.run(WriteClipboard.make({ value: $.props.value })),
      SucceededWriteClipboard: ({ value }) =>
        $.evolve({ copied: true })
          .run(WaitBeforeReset.make({ timeout: $.props.timeout ?? 1000 }))
          .emit(CopyButtonEvents.Copied({ value })),
      FailedWriteClipboard: () => $.evolve({ copied: false }),
      CompletedWaitBeforeReset: () => $.evolve({ copied: false })
    }),
  parts: (p, model) => ({
    copied: model.copied,
    /** The element whose click copies `value`. */
    copy: p.part((b) => b.on("click", CopyButtonMessage.ClickedCopy()))
  })
})
