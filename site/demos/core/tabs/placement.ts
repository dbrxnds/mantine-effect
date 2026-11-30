import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const TabsPlacementDemo = Html.component({
  name: "TabsPlacementDemo",
  props: Schema.Struct({ placement: Schema.Literals(["left", "right"]) }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "gallery" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) => {
    const panelStyle = h.props.placement === "left"
      ? { paddingLeft: "var(--mantine-spacing-xs)" }
      : { paddingRight: "var(--mantine-spacing-xs)" }
    return Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      orientation: "vertical",
      placement: h.props.placement,
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "gallery" }).children("Gallery"),
          tabs.tab({ value: "messages" }).children("Messages"),
          tabs.tab({ value: "settings" }).children("Settings")
        ),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery tab content"),
        tabs.panel({ value: "messages", style: panelStyle }).children("Messages tab content"),
        tabs.panel({ value: "settings", style: panelStyle }).children("Settings tab content")
      ]
    })
  }
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => TabsPlacementDemo(h, { props: { placement: props.placement } }),
  code: (props) => `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const panelStyle = { ${props.placement === "left" ? "paddingLeft" : "paddingRight"}: "var(--mantine-spacing-xs)" }

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "gallery" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      orientation: "vertical",${props.placement === "left" ? "" : `\n      placement: "${props.placement}",`}
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "gallery" }).children("Gallery"),
          tabs.tab({ value: "messages" }).children("Messages"),
          tabs.tab({ value: "settings" }).children("Settings")
        ),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery tab content"),
        tabs.panel({ value: "messages", style: panelStyle }).children("Messages tab content"),
        tabs.panel({ value: "settings", style: panelStyle }).children("Settings tab content")
      ]
    })
})
`,
  controls: [{ prop: "placement", type: "segmented", initialValue: "left", libraryValue: "left", data: ["left", "right"] }]
}
