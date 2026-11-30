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
  name: "SplitterCssUnitsDemo",
  model: Schema.Struct({ sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: Msg
}).make({
  init: () => ({ sizes: ["240px", 100] }),
  update: ($, { sizes }) => $.evolve({ sizes }),
  view: (h, model) =>
    Splitter(h, {
      sizes: model.sizes,
      onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
      h: 200,
      panes: [
        {
          defaultSize: "240px",
          min: "160px",
          max: "50%",
          bg: "blue",
          c: "white",
          fw: 500,
          style: centered,
          children: "Fixed 240px sidebar"
        },
        {
          defaultSize: 100,
          bg: "teal",
          c: "white",
          fw: 500,
          style: centered,
          children: "Flexible content"
        }
      ]
    })
})

export const meta = { centered: true, maxWidth: "100%" }
