import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"
import { ChatCircleIcon, GearSixIcon, ImageIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

// Mantine's `pt="xs"` on the panels
const panelStyle = { paddingTop: "var(--mantine-spacing-xs)" }

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const TabsStylesApiDemo = Html.component({
  name: "TabsStylesApiDemo",
  props: Schema.Struct({ classNames: Schema.Record(Schema.String, Schema.String) }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "gallery" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      classNames: h.props.classNames,
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "gallery", leftSection: ImageIcon(h, { size: 12 }) }).children("Gallery"),
          tabs.tab({ value: "messages", leftSection: ChatCircleIcon(h, { size: 12 }) }).children("Messages"),
          tabs.tab({ value: "settings", rightSection: GearSixIcon(h, { size: 12 }) }).children("Settings")
        ),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery tab content"),
        tabs.panel({ value: "messages", style: panelStyle }).children("Messages tab content"),
        tabs.panel({ value: "settings", style: panelStyle }).children("Settings tab content")
      ]
    })
})

export const stylesApi: StylesApiDemo = {
  component: "Tabs",
  render: (h, props) => TabsStylesApiDemo(h, { props: { classNames: props.classNames ?? {} } }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"
import { ChatCircleIcon, GearSixIcon, ImageIcon } from "#icons"

// Mantine's \`pt="xs"\` on the panels
const panelStyle = { paddingTop: "var(--mantine-spacing-xs)" }

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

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
      onChange: (value) => Msg.SelectedTab({ value }){{, props}},
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "gallery", leftSection: ImageIcon(h, { size: 12 }) }).children("Gallery"),
          tabs.tab({ value: "messages", leftSection: ChatCircleIcon(h, { size: 12 }) }).children("Messages"),
          tabs.tab({ value: "settings", rightSection: GearSixIcon(h, { size: 12 }) }).children("Settings")
        ),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery tab content"),
        tabs.panel({ value: "messages", style: panelStyle }).children("Messages tab content"),
        tabs.panel({ value: "settings", style: panelStyle }).children("Settings tab content")
      ]
    })
})
`
}

export const meta = { centered: true, maxWidth: "100%" }
