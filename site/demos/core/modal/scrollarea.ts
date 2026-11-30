import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Modal, ScrollAreaAutosize } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenModal: {}, RequestedCloseModal: {} })

export const Demo = Html.component({
  name: "ModalScrollareaDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenModal: () => $.evolve({ opened: true }),
      RequestedCloseModal: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Modal(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseModal(),
        title: "Header is sticky",
        scrollAreaComponent: ({ style, children }) => ScrollAreaAutosize(h, { style, children }),
        children: Array.from({ length: 100 }, () => h.p.children("Modal with scroll"))
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
