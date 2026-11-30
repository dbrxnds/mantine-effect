import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Splitter } from "mantine-effect"

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Size = Schema.Union([Schema.Number, Schema.String])

const Msg = UiSchema.TaggedEnum({
  ResizedOuterPanes: { sizes: Schema.Array(Size) },
  ResizedInnerPanes: { sizes: Schema.Array(Size) }
})

// Two Splitters in one component: each takes a `key`
export const Demo = Html.component({
  name: "SplitterNestedDemo",
  model: Schema.Struct({ outer: Schema.Array(Size), inner: Schema.Array(Size) }),
  message: Msg
}).make({
  init: () => ({ outer: [30, 70], inner: [60, 40] }),
  update: {
    ResizedOuterPanes: ($, { sizes }) => $.evolve({ outer: sizes }),
    ResizedInnerPanes: ($, { sizes }) => $.evolve({ inner: sizes })
  },
  view: (h, model) =>
    Splitter(h, {
      key: "outer",
      sizes: model.outer,
      onSizeChange: (sizes) => Msg.ResizedOuterPanes({ sizes }),
      h: 350,
      panes: [
        {
          defaultSize: 30,
          min: 15,
          bg: "blue",
          c: "white",
          fw: 500,
          style: centered,
          children: "Sidebar"
        },
        {
          defaultSize: 70,
          min: 30,
          children: Splitter(h, {
            key: "inner",
            sizes: model.inner,
            onSizeChange: (sizes) => Msg.ResizedInnerPanes({ sizes }),
            orientation: "vertical",
            h: "100%",
            panes: [
              {
                defaultSize: 60,
                min: 20,
                bg: "teal",
                c: "white",
                fw: 500,
                style: centered,
                children: "Editor"
              },
              {
                defaultSize: 40,
                min: 20,
                bg: "grape",
                c: "white",
                fw: 500,
                style: centered,
                children: "Terminal"
              }
            ]
          })
        }
      ]
    })
})

export const meta = { centered: true, maxWidth: "100%" }
