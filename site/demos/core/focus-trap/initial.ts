import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, FocusTrap, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "FocusTrapInitialDemo",
  model: Schema.Struct({ active: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ active: false }),
  update: ($, message) => Msg.match(message, { ClickedToggle: () => $.evolve({ active: (active) => !active }) }),
  view: (h, model) =>
    Box(h, { maw: 400, mx: "auto" }).children(
      Button(h, { onPress: Msg.ClickedToggle() }).children(`${model.active ? "Deactivate" : "Activate"} focus trap`),
      FocusTrap(h, {
        active: model.active,
        children: h.div.children(
          TextInput(h, { mt: "sm", label: "First input", placeholder: "First input" }),
          TextInput(h, { mt: "sm", label: "Second input", placeholder: "Second input", attrs: { "data-autofocus": "true" } }),
          TextInput(h, { mt: "sm", label: "Third input", placeholder: "Third input" })
        )
      })
    )
})
