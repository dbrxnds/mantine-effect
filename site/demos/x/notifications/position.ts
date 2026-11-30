import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, NotificationPosition, NotificationsProvider, notifications } from "mantine-effect"

const positions = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "top-center",
  "bottom-center"
] as const

const Msg = UiSchema.TaggedEnum({ ClickedPosition: { position: NotificationPosition } })

export const Demo = Html.component({
  name: "NotificationsPositionDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedPosition: ({ position }) =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: `Notification at ${position}`,
            message: `Notification at ${position} message`,
            position
          })
        )
    }),
  view: (h) =>
    Group(h).children(
      ...positions.map((position) =>
        Button(h, { onPress: Msg.ClickedPosition({ position }) }).children(position)
      )
    )
})

export const meta = { centered: true }
