import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Modal, PasswordInput, Stack, TextInput } from "mantine-effect"
import { XCircleIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedOpenModal: {}, RequestedCloseModal: {} })

const AuthenticationForm = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    TextInput(h, { label: "Email", placeholder: "hello@mantine.dev" }),
    PasswordInput(h, { label: "Password", placeholder: "Your password" }),
    Button(h, { fullWidth: true, mt: "xs" }).children("Login")
  )

export const Demo = Html.component({
  name: "ModalCloseIconDemo",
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
        title: "Authentication",
        closeButtonProps: { icon: XCircleIcon(h, { size: 20 }) },
        children: AuthenticationForm(h)
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
