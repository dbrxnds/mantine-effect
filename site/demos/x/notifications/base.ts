import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedShow: {} })

export const Demo = Html.component({
  name: "NotificationsBaseDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      // Sends the request to the `Notifications` drawn above the app.
      ClickedShow: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "Default notification",
            message: "Do not forget to star Mantine on GitHub! 🌟"
          })
        )
    }),
  view: (h) => Button(h, { onPress: Msg.ClickedShow() }).children("Show notification")
})

export const meta = { centered: true }
