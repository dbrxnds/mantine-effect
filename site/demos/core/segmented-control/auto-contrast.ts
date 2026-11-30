import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl, Stack } from "mantine-effect"

const data = ["React", "Angular", "Vue", "Svelte"]

const Msg = UiSchema.TaggedEnum({
  PickedRegular: { value: Schema.String },
  PickedContrast: { value: Schema.String }
})

export const Demo = Html.component({
  name: "SegmentedControlAutoContrastDemo",
  model: Schema.Struct({ regular: Schema.String, contrast: Schema.String }),
  message: Msg
}).make({
  init: () => ({ regular: "React", contrast: "React" }),
  update: {
    PickedRegular: ($, { value }) => $.evolve({ regular: value }),
    PickedContrast: ($, { value }) => $.evolve({ contrast: value })
  },
  view: (h, model) =>
    Stack(h).children(
      SegmentedControl(h, {
        key: "regular",
        color: "lime.4",
        data,
        value: model.regular,
        onChange: (value) => Msg.PickedRegular({ value })
      }),
      SegmentedControl(h, {
        key: "contrast",
        color: "lime.4",
        autoContrast: true,
        data,
        value: model.contrast,
        onChange: (value) => Msg.PickedContrast({ value })
      })
    )
})

export const meta = { centered: true }
