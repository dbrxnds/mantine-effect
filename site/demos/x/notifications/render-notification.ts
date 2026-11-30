import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Avatar, Button, Group, Notifications, NotificationsProvider, notifications, rem, Text } from "mantine-effect"

// The notification's buttons hide it: a component drawn inside `Notifications`
// sends to it. Content from `types` can't require an owner, so the component
// names the provider as an optional owner: the send reaches it all the same.
const ActionsMsg = UiSchema.TaggedEnum({ ClickedReply: {}, ClickedDismiss: {} })

const MessageActions = Html.component({
  name: "NotificationsMessageActions",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({}),
  message: ActionsMsg,
  reads: { provider: { owner: NotificationsProvider, optional: true } }
}).make({
  init: () => ({}),
  update: ($, message) =>
    ActionsMsg.match(message, {
      ClickedReply: () => $.send(NotificationsProvider, notifications.hide($.props.id)),
      ClickedDismiss: () => $.send(NotificationsProvider, notifications.hide($.props.id))
    }),
  view: (h) =>
    Group(h, { gap: "xs", mt: 8 }).children(
      Button(h, { size: "compact-xs", variant: "filled", onPress: ActionsMsg.ClickedReply() }).children("Reply"),
      Button(h, { size: "compact-xs", variant: "default", onPress: ActionsMsg.ClickedDismiss() }).children("Dismiss")
    )
})

const Msg = UiSchema.TaggedEnum({ ClickedShow: {} })

const ShowButton = Html.component({
  name: "NotificationsRenderNotificationButton",
  model: Schema.Struct({ count: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ count: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedShow: () =>
        $.evolve({ count: (count) => count + 1 }).send(
          NotificationsProvider,
          notifications.show({ id: `message-${$.model.count}`, type: "message", autoClose: false, message: "" })
        )
    }),
  view: (h) =>
    Group(h, { justify: "center" }).children(
      Button(h, { onPress: Msg.ClickedShow() }).children("Show custom notification")
    )
})

// `renderNotification` is content, so it comes with the notification's `type`
// from `Notifications`' `types`. An app sets `types` on its one `Notifications`.
export const view = <Msg>(h: Html.H<Msg>) =>
  Notifications(h, {
    types: {
      message: {
        renderNotification: (notification) =>
          h.div
            .style({
              display: "flex",
              alignItems: "center",
              gap: rem(12),
              padding: rem(16),
              borderRadius: rem(8),
              backgroundColor: "var(--mantine-color-body)",
              border: "1px solid var(--mantine-color-default-border)",
              boxShadow: "var(--mantine-shadow-lg)",
              userSelect: "none"
            })
            .children(
              Avatar(h, { src: null, radius: "xl", color: "blue" }).children("DM"),
              h.div.style({ flex: "1", minWidth: "0" }).children(
                Text(h, { size: "sm", fw: 600 }).children("Dan sent you a message"),
                Text(h, { size: "xs", c: "dimmed", lineClamp: 1 }).children("Hey, are you free for a quick call?"),
                MessageActions(h, { key: notification.id, props: { id: notification.id } })
              )
            )
      }
    },
    children: ShowButton(h, {})
  })
