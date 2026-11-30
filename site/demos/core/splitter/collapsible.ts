import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Splitter } from "mantine-effect"

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Size = Schema.Union([Schema.Number, Schema.String])

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Size) },
  ClickedToggleSidebar: {}
})

// No `splitterRef`: the Model owns the sizes, so toggling the sidebar is
// setting them, keeping the sizes it had to expand it again
export const Demo = Html.component({
  name: "SplitterCollapsibleDemo",
  model: Schema.Struct({ sizes: Schema.Array(Size), expandedSizes: Schema.Array(Size) }),
  message: Msg
}).make({
  init: () => ({ sizes: [30, 70], expandedSizes: [30, 70] }),
  update: {
    ResizedPanes: ($, { sizes }) => $.evolve({ sizes }),
    ClickedToggleSidebar: ($) => {
      const [sidebar = 0, main = 0] = $.model.sizes.map(Number)
      return sidebar === 0
        ? $.evolve({ sizes: $.model.expandedSizes })
        : $.evolve({ sizes: [0, sidebar + main], expandedSizes: $.model.sizes })
    }
  },
  view: (h, model) =>
    h.div.children(
      Splitter(h, {
        sizes: model.sizes,
        onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
        h: 200,
        panes: [
          {
            defaultSize: 30,
            min: 20,
            collapsible: true,
            bg: "blue",
            c: "white",
            fw: 500,
            style: centered,
            children: "Collapsible sidebar"
          },
          {
            defaultSize: 70,
            min: 30,
            bg: "teal",
            c: "white",
            fw: 500,
            style: centered,
            children: "Main content"
          }
        ]
      }),
      Group(h, { mt: "md" }).children(
        Button(h, { size: "xs", onPress: Msg.ClickedToggleSidebar() }).children("Toggle sidebar")
      )
    )
})

export const meta = { centered: true, maxWidth: "100%" }
