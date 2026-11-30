import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Badge, Button, Group, Modal, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedOpenModal: {},
  RequestedCloseModal: {},
  ClickedAddBadge: {},
  ClickedRemoveBadge: {}
})

export const Demo = Html.component({
  name: "ModalSizeAutoDemo",
  model: Schema.Struct({ opened: Schema.Boolean, count: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ opened: false, count: 3 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenModal: () => $.evolve({ opened: true }),
      RequestedCloseModal: () => $.evolve({ opened: false }),
      ClickedAddBadge: () => $.evolve({ count: (count) => count + 1 }),
      ClickedRemoveBadge: () => $.evolve({ count: (count) => Math.max(0, count - 1) })
    }),
  view: (h, model) =>
    h.div.children(
      Modal(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseModal(),
        size: "auto",
        title: "Modal size auto",
        children: [
          Text(h).children("Modal with size auto will fits its content"),
          Group(h, { wrap: "nowrap", mt: "md" }).children(
            Array.from({ length: model.count }, (_, index) => Badge(h).children(`Badge ${index}`))
          ),
          Group(h, { mt: "xl" }).children(
            Button(h, { onPress: Msg.ClickedAddBadge() }).children("Add badge"),
            Button(h, { onPress: Msg.ClickedRemoveBadge() }).children("Remove badge")
          )
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
