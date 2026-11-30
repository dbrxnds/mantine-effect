import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const TabsPositionDemo = Html.component({
  name: "TabsPositionDemo",
  props: Schema.Struct({ grow: Schema.Boolean, justify: Schema.String }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "first" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabs) =>
        tabs.list(h.props).children(
          tabs.tab({ value: "first" }).children("First tab"),
          tabs.tab({ value: "second" }).children("Second tab"),
          tabs.tab({ value: "third" }).children("Third tab")
        )
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => TabsPositionDemo(h, { props: { grow: props.grow, justify: props.justify } }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "first" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabs) =>
        tabs.list({{props}}).children(
          tabs.tab({ value: "first" }).children("First tab"),
          tabs.tab({ value: "second" }).children("Second tab"),
          tabs.tab({ value: "third" }).children("Third tab")
        )
    })
})
`,
  controls: [
    { prop: "grow", type: "boolean", initialValue: false, libraryValue: false },
    {
      prop: "justify",
      type: "select",
      initialValue: "flex-start",
      libraryValue: "flex-start",
      data: ["flex-start", "center", "flex-end", "space-between"]
    }
  ]
}

export const meta = { centered: true, maxWidth: "100%" }
