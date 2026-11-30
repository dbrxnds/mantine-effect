import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Code, NotificationsProvider, notifications, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedShow: {} })

export const Demo = Html.component({
  name: "NotificationsStoreDemo",
  model: Schema.Struct({ counter: Schema.Number }),
  message: Msg,
  // Mantine's `useNotifications`: the provider's state, read from the `Notifications` above.
  reads: { notificationsStore: NotificationsProvider }
}).make({
  init: () => ({ counter: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedShow: () =>
        $.evolve({ counter: (counter) => counter + 1 }).send(
          NotificationsProvider,
          notifications.show({
            title: `Notification ${$.model.counter}`,
            message: "Most notifications are added to queue"
          })
        )
    }),
  view: (h) => {
    const notificationsStore = h.reads.notificationsStore
    return h.div.children(
      Button(h, { onPress: Msg.ClickedShow(), mb: "md" }).children("Show notification"),
      Text(h).children("Notifications state"),
      Code(h, { block: true }).children(JSON.stringify(notificationsStore.notifications, null, 2)),
      Text(h, { mt: "md" }).children("Notifications queue"),
      Code(h, { block: true }).children(JSON.stringify(notificationsStore.queue, null, 2))
    )
  }
})
