import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Button,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  ModalRoot,
  ModalTitle
} from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenModal: {}, RequestedCloseModal: {} })

export const Demo = Html.component({
  name: "ModalCompositionDemo",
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
      ModalRoot(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseModal(),
        children: (modal) => [
          ModalOverlay(modal),
          ModalContent(modal).children(
            ModalHeader(modal).children(ModalTitle(modal).children("Modal title"), ModalCloseButton(modal)),
            ModalBody(modal).children("Modal content")
          )
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
