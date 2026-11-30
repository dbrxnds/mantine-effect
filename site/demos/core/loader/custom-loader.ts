import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Group, LoadingOverlay, Paper, PasswordInput, Stack, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  UpdatedEmail: { email: Schema.String },
  UpdatedPassword: { password: Schema.String }
})

export const Demo = Html.component({
  name: "LoaderCustomLoaderDemo",
  model: Schema.Struct({ visible: Schema.Boolean, email: Schema.String, password: Schema.String }),
  message: Msg
}).make({
  init: () => ({ visible: false, email: "", password: "" }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () => $.evolve({ visible: (visible) => !visible }),
      UpdatedEmail: ({ email }) => $.evolve({ email }),
      UpdatedPassword: ({ password }) => $.evolve({ password })
    }),
  view: (h, model) =>
    h.div.children(
      Box(h, { pos: "relative" }).children(
        LoadingOverlay(h, { visible: model.visible, loaderProps: { children: "Loading..." } }),
        // ...other content
        Paper(h, { withBorder: true, p: "lg", radius: "md" }).children(
          Stack(h).children(
            TextInput(h, {
              label: "Email",
              placeholder: "you@mantine.dev",
              value: model.email,
              onChange: (email) => Msg.UpdatedEmail({ email })
            }),
            PasswordInput(h, {
              label: "Password",
              placeholder: "Your password",
              value: model.password,
              onChange: (password) => Msg.UpdatedPassword({ password })
            })
          )
        )
      ),
      Group(h, { justify: "center", mt: "xl" }).children(
        Button(h, { onPress: Msg.ClickedToggle() }).children("Toggle overlay")
      )
    )
})

export const meta = { centered: true, maxWidth: 400, dimmed: true }
