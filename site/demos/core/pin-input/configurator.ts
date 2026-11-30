import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PinInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ UpdatedCode: { value: Schema.String } })

const PinInputConfigurator = Html.component({
  name: "PinInputConfiguratorDemo",
  props: Schema.Struct({
    size: Schema.String,
    length: Schema.Number,
    mask: Schema.Boolean,
    placeholder: Schema.String,
    disabled: Schema.Boolean,
    error: Schema.Boolean,
    type: Schema.Literals(["alphanumeric", "number"])
  }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedCode: ({ value }) => $.evolve({ value }) }),
  // PinInput returns Mantine's fragment (the cells and the hidden input); a view returns one node.
  view: (h, model) =>
    h.div.children(
      ...PinInput(h, {
        ...h.props,
        value: model.value.slice(0, h.props.length),
        onChange: (value) => Msg.UpdatedCode({ value })
      })
    )
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    PinInputConfigurator(h, {
      props: {
        size: String(props.size),
        length: typeof props.length === "number" ? props.length : 4,
        mask: props.mask === true,
        placeholder: String(props.placeholder ?? ""),
        disabled: props.disabled === true,
        error: props.error === true,
        type: props.type === "number" ? "number" : "alphanumeric"
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PinInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedCode: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedCode: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    h.div.children(...PinInput(h, { value: model.value, onChange: (value) => Msg.UpdatedCode({ value }){{, props}} }))
})
`,
  controls: [
    { prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "length", type: "number", initialValue: 4, libraryValue: 4, min: 1, max: 5 },
    { prop: "mask", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "placeholder", type: "string", initialValue: "○", libraryValue: "○" },
    { prop: "disabled", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "error", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "type", type: "select", initialValue: "alphanumeric", libraryValue: "alphanumeric", data: ["alphanumeric", "number"] }
  ]
}

export const meta = { centered: true }
