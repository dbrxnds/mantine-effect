import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, FocusTrapInitialFocus, Modal, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenModal: {}, RequestedCloseModal: {} })

export const Demo = Html.component({
  name: "ModalInitialFocusTrapDemo",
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
        title: "Focus demo",
        children: [
          FocusTrapInitialFocus(h),
          TextInput(h, { label: "First input", placeholder: "First input" }),
          TextInput(h, {
            label: "Input with initial focus",
            placeholder: "It has data-autofocus attribute",
            mt: "md",
            attrs: { "data-autofocus": "true" }
          })
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
