import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"
import { ChatCircleIcon, GearSixIcon, ImageIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const TabsUsageDemo = Html.component({
  name: "TabsUsageDemo",
  props: Schema.Struct({
    color: Schema.String,
    variant: Schema.String,
    radius: Schema.String,
    orientation: Schema.Literals(["horizontal", "vertical"])
  }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "gallery" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) => {
    const panelStyle = h.props.orientation === "vertical"
      ? { paddingInlineStart: "var(--mantine-spacing-xs)" }
      : { paddingTop: "var(--mantine-spacing-xs)" }
    return Tabs(h, {
      ...h.props,
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "gallery", leftSection: ImageIcon(h, { size: 12 }) }).children("Gallery"),
          tabs.tab({ value: "messages", leftSection: ChatCircleIcon(h, { size: 12 }) }).children("Messages"),
          tabs.tab({ value: "settings", leftSection: GearSixIcon(h, { size: 12 }) }).children("Settings")
        ),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery tab content"),
        tabs.panel({ value: "messages", style: panelStyle }).children("Messages tab content"),
        tabs.panel({ value: "settings", style: panelStyle }).children("Settings tab content")
      ]
    })
  }
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    TabsUsageDemo(h, {
      props: { color: props.color, variant: props.variant, radius: props.radius, orientation: props.orientation }
    }),
  code: (props) => `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"
import { ChatCircleIcon, GearSixIcon, ImageIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const panelStyle = ${
    props.orientation === "vertical"
      ? `{ paddingInlineStart: "var(--mantine-spacing-xs)" }`
      : `{ paddingTop: "var(--mantine-spacing-xs)" }`
  }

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
      onChange: (value) => Msg.SelectedTab({ value }),${
    [
      props.color !== "blue" ? `\n      color: "${props.color}",` : "",
      props.variant !== "default" ? `\n      variant: "${props.variant}",` : "",
      props.radius !== "md" ? `\n      radius: "${props.radius}",` : "",
      props.orientation !== "horizontal" ? `\n      orientation: "${props.orientation}",` : ""
    ].join("")
  }
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "gallery", leftSection: ImageIcon(h, { size: 12 }) }).children("Gallery"),
          tabs.tab({ value: "messages", leftSection: ChatCircleIcon(h, { size: 12 }) }).children("Messages"),
          tabs.tab({ value: "settings", leftSection: GearSixIcon(h, { size: 12 }) }).children("Settings")
        ),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery tab content"),
        tabs.panel({ value: "messages", style: panelStyle }).children("Messages tab content"),
        tabs.panel({ value: "settings", style: panelStyle }).children("Settings tab content")
      ]
    })
})
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    {
      prop: "variant",
      type: "segmented",
      initialValue: "default",
      libraryValue: "default",
      data: [
        { value: "default", label: "Default" },
        { value: "outline", label: "Outline" },
        { value: "pills", label: "Pills" }
      ]
    },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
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
