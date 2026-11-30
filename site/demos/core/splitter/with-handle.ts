import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Splitter } from "mantine-effect"

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }
})

// The Model owns the sizes: without `sizes` and `onSizeChange` the panes keep their `defaultSize`
export const Demo = Html.component({
  name: "SplitterWithHandleDemo",
  model: Schema.Struct({ sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: Msg
}).make({
  init: () => ({ sizes: [50, 50] }),
  update: ($, { sizes }) => $.evolve({ sizes }),
  view: (h, model) =>
    Splitter(h, {
      sizes: model.sizes,
      onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
      withHandle: false,
      h: 200,
      panes: [
        {
          defaultSize: 50,
          min: 20,
          bg: "blue",
          c: "white",
          fw: 500,
          style: centered,
          children: "First pane"
        },
        {
          defaultSize: 50,
          min: 20,
          bg: "teal",
          c: "white",
          fw: 500,
          style: centered,
          children: "Second pane"
        }
      ]
    })
})

export const meta = { centered: true, maxWidth: "100%" }
