import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedDefault: {}, ClickedShort: {}, ClickedNever: {} })

export const Demo = Html.component({
  name: "NotificationsAutocloseDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedDefault: () =>
        $.send(NotificationsProvider, notifications.show({ message: "I will close in 4 seconds" })),
      ClickedShort: () =>
        $.send(NotificationsProvider, notifications.show({ message: "I will close in 500ms", autoClose: 500 })),
      ClickedNever: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            color: "blue",
            title: "I will never close",
            message: "unless you click X",
            autoClose: false
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedDefault() }).children("Notifications Provider timeout"),
      Button(h, { onPress: Msg.ClickedShort() }).children("Closes in 500ms"),
      Button(h, { onPress: Msg.ClickedNever() }).children("Never closes automatically")
    )
})
