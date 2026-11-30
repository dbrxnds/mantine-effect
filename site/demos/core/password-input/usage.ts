import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PasswordInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ToggledVisibility: { visible: Schema.Boolean } })

const PasswordInputUsage = Html.component({
  name: "PasswordInputUsageDemo",
  props: Schema.Struct({
    variant: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    label: Schema.String,
    withAsterisk: Schema.Boolean,
    description: Schema.String,
    error: Schema.String
  }),
  model: Schema.Struct({ visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: false }),
  update: ($, message) => Msg.match(message, { ToggledVisibility: ({ visible }) => $.evolve({ visible }) }),
  view: (h, model) =>
    PasswordInput(h, {
      ...h.props,
      placeholder: "Input placeholder",
      visible: model.visible,
      onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    PasswordInputUsage(h, {
      props: {
        variant: String(props.variant),
        size: String(props.size),
        radius: String(props.radius),
        label: String(props.label ?? ""),
        withAsterisk: props.withAsterisk === true,
        description: String(props.description ?? ""),
        error: String(props.error ?? "")
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PasswordInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledVisibility: { visible: Schema.Boolean } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: false }),
  update: ($, message) => Msg.match(message, { ToggledVisibility: ({ visible }) => $.evolve({ visible }) }),
  view: (h, model) =>
    PasswordInput(h, {
      placeholder: "Input placeholder",
      visible: model.visible,
      onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible }){{, props}}
    })
})
`,
  controls: [
    { type: "segmented", prop: "variant", data: ["default", "filled", "unstyled"], initialValue: "default", libraryValue: "default" },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: "" },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: "" },
    { type: "string", prop: "error", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
