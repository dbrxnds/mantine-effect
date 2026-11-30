import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedShow: {}, ClickedCleanQueue: {}, ClickedCleanAll: {} })

export const Demo = Html.component({
  name: "NotificationsCleanDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedShow: () => {
        const [first, ...rest] = Array.from({ length: 10 }, (_, index) =>
          notifications.show({
            title: `Notification ${index + 1}`,
            message: "Most notifications are added to queue",
            autoClose: false
          }))
        return rest.reduce((step, show) => step.send(NotificationsProvider, show), $.send(NotificationsProvider, first!))
      },
      ClickedCleanQueue: () => $.send(NotificationsProvider, notifications.cleanQueue()),
      ClickedCleanAll: () => $.send(NotificationsProvider, notifications.clean())
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedShow() }).children("Show 10 notifications"),
      Button(h, { variant: "default", onPress: Msg.ClickedCleanQueue() }).children("Clean queue"),
      Button(h, { variant: "outline", color: "red", onPress: Msg.ClickedCleanAll() }).children("Clean all")
    )
})
