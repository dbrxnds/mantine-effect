import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

// Mantine's `pt="xs"` on the panels
const panelStyle = { paddingTop: "var(--mantine-spacing-xs)" }

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "TabsColorsDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "first" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      color: "teal",
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "first" }).children("Teal tab"),
          tabs.tab({ value: "second", color: "blue" }).children("Blue tab")
        ),
        tabs.panel({ value: "first", style: panelStyle }).children(
          "First tab color is teal, it gets this value from context"
        ),
        tabs.panel({ value: "second", style: panelStyle }).children(
          "Second tab color is blue, it gets this value from props, props have the priority and will override context value"
        )
      ]
    })
})
