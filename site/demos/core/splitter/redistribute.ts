import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Splitter } from "mantine-effect"

const colors = ["blue", "teal", "grape", "orange"] as const
const labels = ["Panel A", "Panel B", "Panel C", "Panel D"]

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }
})

// The Model owns the sizes: without `sizes` and `onSizeChange` the panes keep their `defaultSize`
export const Demo = Html.component({
  name: "SplitterRedistributeDemo",
  model: Schema.Struct({ sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: Msg
}).make({
  init: () => ({ sizes: [25, 25, 25, 25] }),
  update: ($, { sizes }) => $.evolve({ sizes }),
  view: (h, model) =>
    Splitter(h, {
      sizes: model.sizes,
      onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
      redistribute: "nearest",
      h: 200,
      panes: labels.map((label, i) => ({
        defaultSize: 25,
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
