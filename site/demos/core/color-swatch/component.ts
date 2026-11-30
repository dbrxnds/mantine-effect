import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { CheckIcon, ColorSwatch } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedSwatch: {} })

export const Demo = Html.component({
  name: "ColorSwatchComponentDemo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: true }),
  update: { ClickedSwatch: ($) => $.evolve({ checked: (checked) => !checked }) },
  view: (h, model) =>
    ColorSwatch(h, {
      component: "button",
      color: "var(--mantine-color-grape-6)",
      onPress: Msg.ClickedSwatch(),
      c: "white",
      style: { cursor: "pointer" }
    }).children(model.checked ? CheckIcon(h, { size: 12 }) : null)
})

export const meta = { centered: true }
