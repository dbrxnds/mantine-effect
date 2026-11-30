import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl, type SegmentedControlOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedSegment: { value: Schema.String } })

// The SegmentedControl with the controls' options, owning its value as the other demos do.
const SegmentedControlColorDemo = Html.component({
  name: "SegmentedControlColorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "React" }),
  update: { PickedSegment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    SegmentedControl(h, {
      ...(h.props.input as Partial<SegmentedControlOptions<typeof Msg.Type>>),
      data: ["React", "Angular", "Vue", "Svelte"],
      value: model.value,
      onChange: (value) => Msg.PickedSegment({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SegmentedControlColorDemo(h, { props: { input: props } }),
  code: `
import { SegmentedControl } from "mantine-effect"

const view = (h, model) =>
  SegmentedControl(h, {
    data: ["React", "Angular", "Vue", "Svelte"],
    value: model.value,
    onChange: (value) => Msg.PickedSegment({ value }){{, props}}
  })
`,
  controls: [{ prop: "color", type: "color", initialValue: "blue", libraryValue: null }]
}

export const meta = { centered: true }
