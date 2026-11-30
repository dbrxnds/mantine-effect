import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Duration, Effect, Schema } from "effect"
import { Button, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedShow: {},
  CompletedWaitBeforeShow: { index: Schema.Number }
})

// Mantine's `setTimeout(…, 200 * index)`: one wait per notification.
const WaitBeforeShow = Command.make(
  "notifications/WaitBeforeShow",
  { args: { index: Schema.Number } },
  ({ index }) =>
    Effect.sleep(Duration.millis(200 * index)).pipe(Effect.as(Msg.CompletedWaitBeforeShow({ index })))
)

export const Demo = Html.component({
  name: "NotificationsLimitDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedShow: () => $.run(...Array.from({ length: 10 }, (_, index) => WaitBeforeShow.make({ index }))),
      CompletedWaitBeforeShow: ({ index }) =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: `Notification ${index + 1}`,
            message: "Most notifications are added to queue"
          })
        )
    }),
  view: (h) => Button(h, { onPress: Msg.ClickedShow() }).children("Show 10 notifications")
})

export const meta = { centered: true }
