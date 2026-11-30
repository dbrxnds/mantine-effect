import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedTop: {}, ClickedBottom: {} })

export const Demo = Html.component({
  name: "NotificationsAutoCloseProgressPositionDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedTop: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "Progress line at the top",
            message: "This notification will close in 5 seconds",
            withAutoCloseProgress: true,
            autoCloseProgressPosition: "top",
            autoClose: 5000
          })
        ),
      ClickedBottom: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "Progress line at the bottom",
            message: "This notification will close in 5 seconds",
            withAutoCloseProgress: true,
            autoCloseProgressPosition: "bottom",
            autoClose: 5000
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedTop() }).children("Progress at the top"),
      Button(h, { variant: "default", onPress: Msg.ClickedBottom() }).children("Progress at the bottom")
    )
})
