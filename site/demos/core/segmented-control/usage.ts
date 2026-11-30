import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl, type SegmentedControlOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedSegment: { value: Schema.String } })

// The SegmentedControl with the controls' options, owning its value as the other demos do.
const SegmentedControlUsageDemo = Html.component({
  name: "SegmentedControlUsageDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "React" }),
  update: { PickedSegment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    SegmentedControl(h, {
      ...(h.props.input as Partial<SegmentedControlOptions<typeof Msg.Type>>),
      data: ["React", "Angular", "Vue"],
      value: model.value,
      onChange: (value) => Msg.PickedSegment({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SegmentedControlUsageDemo(h, { props: { input: props } }),
  code: `
import { SegmentedControl } from "mantine-effect"

const view = (h, model) =>
  SegmentedControl(h, {
    data: ["React", "Angular", "Vue"],
    value: model.value,
    onChange: (value) => Msg.PickedSegment({ value }){{, props}}
  })
`,
  controls: [
    {
      prop: "orientation",
      type: "segmented",
      initialValue: "horizontal",
      libraryValue: "horizontal",
      data: [{ label: "horizontal", value: "horizontal" }, { label: "vertical", value: "vertical" }]
    },
    { prop: "fullWidth", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "withItemsBorders", type: "boolean", initialValue: true, libraryValue: true },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" }
  ]
}
