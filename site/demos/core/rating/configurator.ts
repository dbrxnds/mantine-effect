import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Rating, type RatingOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ Rated: { value: Schema.Number } })

// The Rating with the controls' options, owning its value as the other demos do.
const RatingConfiguratorDemo = Html.component({
  name: "RatingConfiguratorDemo",
  props: Schema.Struct({
    input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number, Schema.Boolean]))
  }),
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 2 }),
  update: { Rated: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Rating(h, {
      ...(h.props.input as Partial<RatingOptions<typeof Msg.Type>>),
      value: model.value,
      onChange: (value) => Msg.Rated({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => RatingConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Rating } from "mantine-effect"

const view = (h, model) => Rating(h, { value: model.value, onChange: (value) => Msg.Rated({ value }){{, props}} })
`,
  controls: [
    { prop: "color", type: "color", initialValue: "yellow", libraryValue: "yellow" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "count", type: "number", initialValue: 5, libraryValue: 5, min: 1, max: 8 },
    { prop: "highlightSelectedOnly", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
