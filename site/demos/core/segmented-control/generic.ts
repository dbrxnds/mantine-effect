import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedSegment: { value: Schema.String } })

export const Demo = Html.component({
  name: "SegmentedControlGenericDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "16" }),
  update: { PickedSegment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => {
    // Values are strings: 16 and 17 are "16" and "17".
    return SegmentedControl(h, {
      data: [
        { value: "16", label: "16" },
        { value: "17", label: "17" },
        { value: "18+", label: "18 or older" }
      ],
      value: model.value,
      onChange: (value) => Msg.PickedSegment({ value })
    })
  }
})

export const meta = { centered: true }
