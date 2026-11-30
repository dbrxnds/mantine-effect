import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Duration, Effect, Schema } from "effect"
import { Button, Group, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedSave: { shouldFail: Schema.Boolean },
  SucceededSaveDocument: { id: Schema.String, name: Schema.String },
  FailedSaveDocument: { id: Schema.String, message: Schema.String }
})

const saveDocument = (shouldFail: boolean) =>
  Effect.sleep(Duration.seconds(2)).pipe(
    Effect.flatMap(() =>
      shouldFail ? Effect.fail(new Error("Network error")) : Effect.succeed({ name: "report.pdf" })
    )
  )

const SaveDocument = Command.make(
  "notifications/SaveDocument",
  { args: { id: Schema.String, shouldFail: Schema.Boolean } },
  ({ id, shouldFail }) =>
    saveDocument(shouldFail).pipe(
      Effect.match({
        onSuccess: (value) => Msg.SucceededSaveDocument({ id, name: value.name }),
        onFailure: (error) => Msg.FailedSaveDocument({ id, message: error.message })
      })
    )
)

// `notifications.promise` is its three states: `pending` when the work starts,
// then `resolved` or `rejected` from the Command's result.
const loading = {
  title: "Saving document",
  message: "Please wait, it will take a couple of seconds"
}

export const Demo = Html.component({
  name: "NotificationsPromiseDemo",
  model: Schema.Struct({ count: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ count: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedSave: ({ shouldFail }) => {
        const id = `save-document-${$.model.count}`
        return $.evolve({ count: (count) => count + 1 })
          .send(NotificationsProvider, notifications.promise.pending({ id, loading }))
          .run(SaveDocument.make({ id, shouldFail }))
      },
      SucceededSaveDocument: ({ id, name }) =>
        $.send(
          NotificationsProvider,
          notifications.promise.resolved({
            id,
            loading,
            success: { title: "Document saved", message: `${name} was saved successfully` }
          })
        ),
      FailedSaveDocument: ({ id, message }) =>
        $.send(
          NotificationsProvider,
          notifications.promise.rejected({
            id,
            loading,
            error: { title: "Failed to save document", message }
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedSave({ shouldFail: false }) }).children("Save document"),
      Button(h, { color: "red", onPress: Msg.ClickedSave({ shouldFail: true }) }).children("Save document (fails)")
    )
})
