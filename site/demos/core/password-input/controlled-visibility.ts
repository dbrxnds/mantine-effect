import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PasswordInput, Stack } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  UpdatedPassword: { value: Schema.String },
  UpdatedConfirmation: { value: Schema.String },
  ToggledVisibility: { visible: Schema.Boolean }
})

export const Demo = Html.component({
  name: "PasswordInputControlledVisibilityDemo",
  model: Schema.Struct({ password: Schema.String, confirmation: Schema.String, visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ password: "secret", confirmation: "secret", visible: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPassword: ({ value }) => $.evolve({ password: value }),
      UpdatedConfirmation: ({ value }) => $.evolve({ confirmation: value }),
      ToggledVisibility: ({ visible }) => $.evolve({ visible })
    }),
  view: (h, model) =>
    Stack(h).children(
      PasswordInput(h, {
        label: "Password",
        value: model.password,
        onChange: (value) => Msg.UpdatedPassword({ value }),
        visible: model.visible,
        onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible })
      }),
      PasswordInput(h, {
        label: "Confirm password",
        value: model.confirmation,
        onChange: (value) => Msg.UpdatedConfirmation({ value }),
        visible: model.visible,
        onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
