import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Splitter, Text } from "mantine-effect"

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Schema.Number) },
  ClickedPreset: { sizes: Schema.Array(Schema.Number) }
})

export const Demo = Html.component({
  name: "SplitterControlledDemo",
  model: Schema.Struct({ sizes: Schema.Array(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ sizes: [50, 50] }),
  update: {
    ResizedPanes: ($, { sizes }) => $.evolve({ sizes }),
    ClickedPreset: ($, { sizes }) => $.evolve({ sizes })
  },
  view: (h, model) =>
    h.div.children(
      Splitter(h, {
        sizes: model.sizes,
        onSizeChange: (next) => Msg.ResizedPanes({ sizes: next as ReadonlyArray<number> }),
        h: 200,
        panes: [
          {
            defaultSize: 50,
            min: 20,
            bg: "blue",
            c: "white",
            fw: 500,
            style: centered,
            children: `Panel A (${Math.round(model.sizes[0] ?? 0)}%)`
          },
          {
            defaultSize: 50,
            min: 20,
            bg: "teal",
            c: "white",
            fw: 500,
            style: centered,
            children: `Panel B (${Math.round(model.sizes[1] ?? 0)}%)`
          }
        ]
      }),
      Text(h, { size: "sm", mt: "sm" }).children(
        `Current sizes: [${model.sizes.map((s) => Math.round(s)).join(", ")}]`
      ),
      Group(h, { mt: "xs" }).children(
        Button(h, { size: "xs", onPress: Msg.ClickedPreset({ sizes: [30, 70] }) }).children("30 / 70"),
        Button(h, { size: "xs", onPress: Msg.ClickedPreset({ sizes: [50, 50] }) }).children("50 / 50"),
        Button(h, { size: "xs", onPress: Msg.ClickedPreset({ sizes: [70, 30] }) }).children("70 / 30")
      )
    )
})

export const meta = { centered: true, maxWidth: "100%" }
