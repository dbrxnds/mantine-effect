import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Group, NavLink } from "mantine-effect"
import { CaretRightIcon, FingerprintIcon, GaugeIcon, HeartbeatIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ClickedLink: { index: Schema.Number } })

const NavLinkActiveDemo = Html.component({
  name: "NavLinkActiveDemo",
  props: Schema.Struct({ color: Schema.String, variant: Schema.String }),
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 0 }),
  update: ($, { index }) => $.evolve({ active: index }),
  view: (h, model) => {
    const data = [
      { icon: GaugeIcon, label: "Dashboard", description: "Item with description" },
      {
        icon: FingerprintIcon,
        label: "Security",
        rightSection: CaretRightIcon(h, { size: 16, className: "mantine-rotate-rtl" })
      },
      { icon: HeartbeatIcon, label: "Activity" }
    ]
    const items = data.map((item, index) =>
      NavLink(h, {
        href: "#required-for-focus",
        active: index === model.active,
        label: item.label,
        description: item.description,
        rightSection: item.rightSection,
        leftSection: item.icon(h, { size: 16 }),
        onClick: Msg.ClickedLink({ index }),
        color: h.props.color,
        variant: h.props.variant
      })
    )
    return Group(h, { justify: "center" }).children(Box(h, { w: 220 }).children(...items))
  }
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => NavLinkActiveDemo(h, { props: { color: props.color, variant: props.variant } }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Group, NavLink } from "mantine-effect"
import { CaretRightIcon, FingerprintIcon, GaugeIcon, HeartbeatIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedLink: { index: Schema.Number } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 0 }),
  update: ($, { index }) => $.evolve({ active: index }),
  view: (h, model) => {
    const data = [
      { icon: GaugeIcon, label: "Dashboard", description: "Item with description" },
      {
        icon: FingerprintIcon,
        label: "Security",
        rightSection: CaretRightIcon(h, { size: 16, className: "mantine-rotate-rtl" })
      },
      { icon: HeartbeatIcon, label: "Activity" }
    ]
    const items = data.map((item, index) =>
      NavLink(h, {
        href: "#required-for-focus",
        active: index === model.active,
        label: item.label,
        description: item.description,
        rightSection: item.rightSection,
        leftSection: item.icon(h, { size: 16 }),
        onClick: Msg.ClickedLink({ index }){{, props}}
      })
    )
    return Group(h, { justify: "center" }).children(Box(h, { w: 220 }).children(...items))
  }
})
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    {
      prop: "variant",
      type: "segmented",
      data: [
        { value: "subtle", label: "Subtle" },
        { value: "light", label: "Light" },
        { value: "filled", label: "Filled" }
      ],
      libraryValue: "light",
      initialValue: "light"
    }
  ]
}
