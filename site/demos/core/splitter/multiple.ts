import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Splitter } from "mantine-effect"

const colors = ["blue", "teal", "grape"] as const
const labels = ["First", "Second", "Third"]

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }
})

// The Model owns the sizes: without `sizes` and `onSizeChange` the panes keep their `defaultSize`
export const Demo = Html.component({
  name: "SplitterMultipleDemo",
  model: Schema.Struct({ sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: Msg
}).make({
  init: () => ({ sizes: [25, 50, 25] }),
  update: ($, { sizes }) => $.evolve({ sizes }),
  view: (h, model) =>
    Splitter(h, {
      sizes: model.sizes,
      onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
      h: 200,
      panes: labels.map((label, i) => ({
        defaultSize: i === 1 ? 50 : 25,
        min: 10,
        bg: colors[i],
        c: "white",
        fw: 500,
        style: centered,
        children: label
      }))
    })
})

export const meta = { centered: true, maxWidth: "100%" }
