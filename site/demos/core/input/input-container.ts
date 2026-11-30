import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { TextInput, Tooltip } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ FocusedInput: {}, BlurredInput: {} })

export const Demo = Html.component({
  name: "InputInputContainerDemo",
  model: Schema.Struct({ focused: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ focused: false }),
  update: ($, message) =>
    Msg.match(message, {
      FocusedInput: () => $.evolve({ focused: true }),
      BlurredInput: () => $.evolve({ focused: false })
    }),
  view: (h, model) =>
    TextInput(h, {
      label: "TextInput with tooltip",
      description: "Tooltip will be relative to the input",
      placeholder: "Focus me to see tooltip",
      onFocus: Msg.FocusedInput(),
      onBlur: Msg.BlurredInput(),
      inputContainer: (children) =>
        Tooltip(h, { label: "Additional information", position: "top-start", opened: model.focused, children })
    })
})

export const meta = { centered: true, maxWidth: 400 }
