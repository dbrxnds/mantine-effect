import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PasswordInput } from "mantine-effect"
import { EyeIcon, EyeSlashIcon } from "#icons"

const VisibilityToggleIcon = <Msg>(h: Html.H<Msg>, reveal: boolean) =>
  reveal
    ? EyeSlashIcon(h, { style: "width: var(--psi-icon-size); height: var(--psi-icon-size)" })
    : EyeIcon(h, { style: "width: var(--psi-icon-size); height: var(--psi-icon-size)" })

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String }, ToggledVisibility: { visible: Schema.Boolean } })

export const Demo = Html.component({
  name: "PasswordInputVisibilityIconDemo",
  model: Schema.Struct({ value: Schema.String, visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "secret", visible: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      ToggledVisibility: ({ visible }) => $.evolve({ visible })
    }),
  view: (h, model) =>
    PasswordInput(h, {
      maw: 320,
      mx: "auto",
      label: "Change visibility toggle icon",
      placeholder: "Change visibility toggle icon",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      visible: model.visible,
      onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible }),
      visibilityToggleIcon: (reveal) => VisibilityToggleIcon(h, reveal)
    })
})
