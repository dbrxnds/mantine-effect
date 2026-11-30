import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Splitter } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

// Mantine's panes center their label
const centered = { display: "flex", alignItems: "center", justifyContent: "center" }

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }
})

const SplitterUsageDemo = Html.component({
  name: "SplitterUsageDemo",
  props: Schema.Struct({ orientation: Schema.Literals(["horizontal", "vertical"]) }),
  model: Schema.Struct({ sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: Msg
}).make({
  init: () => ({ sizes: [50, 50] }),
  update: ($, { sizes }) => $.evolve({ sizes }),
  view: (h, model) =>
    Splitter(h, {
      ...h.props,
      sizes: model.sizes,
      onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
      h: 200,
      panes: [
        { defaultSize: 50, min: 20, bg: "blue", c: "white", fw: 500, style: centered, children: "First pane" },
        { defaultSize: 50, min: 20, bg: "teal", c: "white", fw: 500, style: centered, children: "Second pane" }
      ]
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SplitterUsageDemo(h, { props: { orientation: props.orientation } }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Splitter } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }
})

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ sizes: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: Msg
}).make({
  init: () => ({ sizes: [50, 50] }),
  update: (\$, { sizes }) => \$.evolve({ sizes }),
  view: (h, model) =>
    Splitter(h, {
      sizes: model.sizes,
      onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
      h: 200{{, props}},
      panes: [
        { defaultSize: 50, min: 20, bg: "blue", children: "First pane" },
        { defaultSize: 50, min: 20, bg: "teal", children: "Second pane" }
      ]
    })
})
`,
  controls: [
    {
      prop: "orientation",
      type: "segmented",
      initialValue: "horizontal",
      libraryValue: "horizontal",
      data: [
        { value: "horizontal", label: "Horizontal" },
        { value: "vertical", label: "Vertical" }
      ]
    }
  ]
}

export const meta = { centered: true, maxWidth: "100%" }
