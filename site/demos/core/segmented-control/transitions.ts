import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, SegmentedControl, Text } from "mantine-effect"

const data = ["React", "Angular", "Vue", "Svelte"]

const Msg = UiSchema.TaggedEnum({
  PickedInstant: { value: Schema.String },
  PickedLinear: { value: Schema.String }
})

export const Demo = Html.component({
  name: "SegmentedControlTransitionsDemo",
  model: Schema.Struct({ instant: Schema.String, linear: Schema.String }),
  message: Msg
}).make({
  init: () => ({ instant: "React", linear: "React" }),
  update: {
    PickedInstant: ($, { value }) => $.evolve({ instant: value }),
    PickedLinear: ($, { value }) => $.evolve({ linear: value })
  },
  view: (h, model) =>
    Box(h).children(
      Text(h, { size: "sm", fw: 500, mt: 3 }).children("No transitions"),
      SegmentedControl(h, {
        key: "instant",
        data,
        transitionDuration: 0,
        value: model.instant,
        onChange: (value) => Msg.PickedInstant({ value })
      }),
      Text(h, { size: "sm", fw: 500, mt: "md" }).children("500ms linear transition"),
      SegmentedControl(h, {
        key: "linear",
        data,
        transitionDuration: 500,
        transitionTimingFunction: "linear",
        value: model.linear,
        onChange: (value) => Msg.PickedLinear({ value })
      })
    )
})

export const meta = { centered: true }
