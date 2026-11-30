import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Tooltip } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "TooltipControlledDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) => Msg.match(message, { ClickedToggle: () => $.evolve({ opened: !$.model.opened }) }),
  view: (h, model) =>
    Tooltip(h, {
      label: "Ctrl + J",
      opened: model.opened,
      children: Button(h, { onPress: Msg.ClickedToggle() }).children("Toggle color scheme")
    })
})

export const meta = { centered: true }
