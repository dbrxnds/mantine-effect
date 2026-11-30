import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PasswordInput, Stack, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedPassword: { value: Schema.String }, ToggledVisibility: { visible: Schema.Boolean } })

export const Demo = Html.component({
  name: "PasswordInputVisibilityToggleFocusableDemo",
  model: Schema.Struct({ password: Schema.String, visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ password: "secret", visible: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPassword: ({ value }) => $.evolve({ password: value }),
      ToggledVisibility: ({ visible }) => $.evolve({ visible })
    }),
  view: (h, model) =>
    Stack(h).children(
      TextInput(h, { label: "Email", placeholder: "your@email.com" }),
      PasswordInput(h, {
        label: "Password",
        value: model.password,
        onChange: (value) => Msg.UpdatedPassword({ value }),
        visible: model.visible,
        onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible }),
        visibilityToggleFocusable: true
      }),
      TextInput(h, { label: "Nickname", placeholder: "Your nickname" })
    )
})

export const meta = { centered: true, maxWidth: 340 }
