import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Modal, PasswordInput, Stack, TextInput } from "mantine-effect"

const SIZES = ["xs", "sm", "md", "lg", "xl", "55rem", "70%", "100%"]

const Msg = UiSchema.TaggedEnum({ ClickedSize: { size: Schema.String }, RequestedCloseModal: {} })

const AuthenticationForm = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    TextInput(h, { label: "Email", placeholder: "hello@mantine.dev" }),
    PasswordInput(h, { label: "Password", placeholder: "Your password" }),
    Button(h, { fullWidth: true, mt: "xs" }).children("Login")
  )

export const Demo = Html.component({
  name: "ModalSizesDemo",
  model: Schema.Struct({ opened: Schema.Boolean, size: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, size: "md" }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedSize: ({ size }) => $.evolve({ size, opened: true }),
      RequestedCloseModal: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Modal(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseModal(),
        title: "Introduce yourself!",
        size: model.size,
        children: AuthenticationForm(h)
      }),
      Group(h, { justify: "center" }).children(
        SIZES.map((size) =>
          Button(h, { variant: "default", onPress: Msg.ClickedSize({ size }) }).children(size)
        )
      )
    )
})
