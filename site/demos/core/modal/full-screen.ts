import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Modal, PasswordInput, Stack, TextInput, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenModal: {}, RequestedCloseModal: {} })

const AuthenticationForm = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    TextInput(h, { label: "Email", placeholder: "hello@mantine.dev" }),
    PasswordInput(h, { label: "Password", placeholder: "Your password" }),
    Button(h, { fullWidth: true, mt: "xs" }).children("Login")
  )

export const Demo = Html.component({
  name: "ModalFullScreenDemo",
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
        title: "This is a fullscreen modal",
        fullScreen: true,
        radius: 0,
        transitionProps: { transition: "fade", duration: 200 },
        children: [
          Text(h, { mb: "xl" }).children(
            "It takes the entire screen and does not have overlay and border-radius, you can use it small screens to save up some space. It also has fade transition by default, but you can change that with transition prop. Now here is an authentication form used in previous examples to see the difference."
          ),
          AuthenticationForm(h)
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
