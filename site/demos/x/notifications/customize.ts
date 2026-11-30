import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Notifications, NotificationsProvider, notifications } from "mantine-effect"

// The stylesheet, which would usually be a CSS module of the app.
const css = `
.custom-notification-root {
  background-color: var(--notification-color, var(--mantine-primary-color-filled));
}

.custom-notification-root::before {
  background-color: var(--mantine-color-white);
}

.custom-notification-description,
.custom-notification-title {
  color: var(--mantine-color-white);
}

.custom-notification-close-button {
  color: var(--mantine-color-white);
}

@media (hover: hover) {
  .custom-notification-close-button:hover {
    background-color: rgba(0, 0, 0, 0.1);
  }
}

@media (hover: none) {
  .custom-notification-close-button:active {
    background-color: rgba(0, 0, 0, 0.1);
  }
}
`

const classes = {
  root: "custom-notification-root",
  title: "custom-notification-title",
  description: "custom-notification-description",
  closeButton: "custom-notification-close-button"
}

const Msg = UiSchema.TaggedEnum({ ClickedDefault: {}, ClickedError: {} })

const Buttons = Html.component({
  name: "NotificationsCustomizeButtons",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedDefault: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            type: "custom",
            title: "Notification with custom styles",
            message: "It is default blue"
          })
        ),
      ClickedError: () =>
        $.send(
          NotificationsProvider,
          notifications.show({
            type: "custom",
            color: "red",
            title: "Notification with custom styles",
            message: "It is red"
          })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedDefault() }).children("Default notification"),
      Button(h, { color: "red", onPress: Msg.ClickedError() }).children("Error notification")
    )
})

// `classNames` isn't Schema data, so it comes with the notification's `type`
// from `Notifications`' `types`. An app sets `types` on its one `Notifications`.
export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    h.el("style").children(css),
    Notifications(h, { types: { custom: { classNames: classes } }, children: Buttons(h, {}) })
  )

export const meta = { centered: true }
