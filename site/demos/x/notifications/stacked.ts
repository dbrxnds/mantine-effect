import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Notifications, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedShow: {} })

const ShowButton = Html.component({
  name: "NotificationsStackedButton",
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
            title: "New notification",
            message: "This notification is part of a stacked layout"
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedShow() }).children("Show stacked notification")
    )
})

// Replace your existing Notifications with layout: "stacked"
export const view = <Msg>(h: Html.H<Msg>) =>
  Notifications(h, { layout: "stacked", position: "bottom-right", children: ShowButton(h, {}) })
