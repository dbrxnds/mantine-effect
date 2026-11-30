import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Duration, Effect, Schema } from "effect"
import { Button, Notifications, NotificationsProvider, notifications } from "mantine-effect"
import { CheckIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({
  ClickedShow: { id: Schema.String },
  CompletedWaitBeforeUpdate: { id: Schema.String }
})

const WaitBeforeUpdate = Command.make(
  "notifications/WaitBeforeUpdate",
  { args: { id: Schema.String } },
  ({ id }) => Effect.sleep(Duration.seconds(3)).pipe(Effect.as(Msg.CompletedWaitBeforeUpdate({ id })))
)

const UpdateButton = Html.component({
  name: "NotificationsUpdateButton",
  model: Schema.Struct({ count: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ count: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      // `notifications.show` returns nothing: name the notification with an `id` to update it later.
      ClickedShow: ({ id }) =>
        $.evolve({ count: (count) => count + 1 })
          .send(
            NotificationsProvider,
            notifications.show({
              id,
              loading: true,
              title: "Loading your data",
              message: "Data will be loaded in 3 seconds, you cannot close this yet",
              autoClose: false,
              allowClose: false
            })
          )
          .run(WaitBeforeUpdate.make({ id })),
      CompletedWaitBeforeUpdate: ({ id }) =>
        $.send(
          NotificationsProvider,
          notifications.update({
            id,
            type: "loaded",
            color: "teal",
            title: "Data was loaded",
            message: "Notification will close in 2 seconds, you can close this notification now",
            loading: false,
            autoClose: 2000,
            allowClose: true
          })
        )
    }),
  view: (h, { count }) =>
    Button(h, { onPress: Msg.ClickedShow({ id: `load-data-${count}` }) }).children("Show update notification")
})

// The icon isn't Schema data, so it comes with the notification's `type` from
// `Notifications`' `types`. An app sets `types` on its one `Notifications`.
export const view = <Msg>(h: Html.H<Msg>) =>
  Notifications(h, {
    types: { loaded: { icon: CheckIcon(h, { size: 18 }) } },
    children: UpdateButton(h, {})
  })

export const meta = { centered: true }
