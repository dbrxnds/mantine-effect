import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedShow: {}, ClickedShowRed: {} })

export const Demo = Html.component({
  name: "NotificationsAutoCloseProgressDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedShow: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "Auto close progress",
            message: "This notification will close in 5 seconds",
            withAutoCloseProgress: true,
            autoClose: 5000
          })
        ),
      ClickedShowRed: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "Something went wrong",
            message: "Progress line uses notification color",
            color: "red",
            withAutoCloseProgress: true,
            autoClose: 8000
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedShow() }).children("Show notification with progress"),
      Button(h, { color: "red", onPress: Msg.ClickedShowRed() }).children("Red notification with progress")
    )
})
