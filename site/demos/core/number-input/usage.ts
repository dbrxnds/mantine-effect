import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue } })

const NumberInputUsage = Html.component({
  name: "NumberInputUsageDemo",
  props: Schema.Struct({
    variant: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    label: Schema.String,
    withAsterisk: Schema.Boolean,
    description: Schema.String,
    error: Schema.String
  }),
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    NumberInput(h, {
      ...h.props,
      placeholder: "Input placeholder",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    NumberInputUsage(h, {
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
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    NumberInput(h, {
      placeholder: "Input placeholder",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }){{, props}}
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
