import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Notifications, NotificationsProvider, notifications } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedLow: {}, ClickedHigh: {} })

// A send reaches the nearest `Notifications` above: the buttons are a
// component inside the dedicated one below.
const Buttons = Html.component({
  name: "NotificationsPriorityButtons",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedLow: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "Low priority",
            message: "I am pushed to the queue when an urgent notification arrives",
            autoClose: false,
            priority: 0
          })
        ),
      ClickedHigh: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            title: "High priority",
            message: "I take the visible slot even when the limit is reached",
            color: "red",
            autoClose: false,
            priority: 10
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { color: "gray", onPress: Msg.ClickedLow() }).children("Show low priority"),
      Button(h, { color: "red", onPress: Msg.ClickedHigh() }).children("Show high priority")
    )
})

// A dedicated Notifications with limit 1, so the priority behavior is easy to see
export const view = <Msg>(h: Html.H<Msg>) =>
  Notifications(h, { limit: 1, position: "top-center", children: Buttons(h, {}) })

export const meta = { centered: true }
