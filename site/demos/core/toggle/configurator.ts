import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Toggle } from "mantine-effect"
import { TextBBoldIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ToggledBold: { active: Schema.Boolean } })

const ToggleConfiguratorDemo = Html.component({
  name: "ToggleConfiguratorDemo",
  props: Schema.Struct({
    variant: Schema.String,
    color: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    autoContrast: Schema.Boolean,
    disabled: Schema.Boolean
  }),
  model: Schema.Struct({ active: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ active: false }),
  update: ($, { active }) => $.evolve({ active }),
  view: (h, model) =>
    Toggle(h, {
      ...h.props,
      "aria-label": "Bold",
      active: model.active,
      onChange: (active) => Msg.ToggledBold({ active })
    }).children(TextBBoldIcon(h, { size: "100%" }))
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ToggleConfiguratorDemo(h, {
      props: {
        variant: props.variant,
        color: props.color,
        size: props.size,
        radius: props.radius,
        autoContrast: props.autoContrast,
        disabled: props.disabled
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Toggle } from "mantine-effect"
import { TextBBoldIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ToggledBold: { active: Schema.Boolean } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ active: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ active: false }),
  update: ($, { active }) => $.evolve({ active }),
  view: (h, model) =>
    Toggle(h, {
      "aria-label": "Bold",
      active: model.active,
      onChange: (active) => Msg.ToggledBold({ active }){{, props}}
    }).children(TextBBoldIcon(h, { size: "100%" }))
})
`,
  controls: [
    { prop: "variant", type: "segmented", data: ["filled", "light"], initialValue: "filled", libraryValue: "filled" },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "autoContrast", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "disabled", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
