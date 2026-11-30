import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Checkbox, CheckboxGroup, type CheckboxGroupOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedFrameworks: { value: Schema.Array(Schema.String) } })

// The group with the controls' options, owning its value as the other demos do.
const CheckboxGroupConfiguratorDemo = Html.component({
  name: "CheckboxGroupConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: ["react"] }),
  update: { PickedFrameworks: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    CheckboxGroup(h, {
      ...(h.props.input as Partial<CheckboxGroupOptions<typeof Msg.Type>>),
      value: model.value,
      onChange: (value) => Msg.PickedFrameworks({ value }),
      children: (group) =>
        Group(h, { mt: "xs" }).children(
          Checkbox(h, { label: "React", ...group.item("react") }),
          Checkbox(h, { label: "Svelte", ...group.item("svelte") }),
          Checkbox(h, { label: "Angular", ...group.item("ng") }),
          Checkbox(h, { label: "Vue", ...group.item("vue") })
        )
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => CheckboxGroupConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Checkbox, CheckboxGroup, Group } from "mantine-effect"

const view = (h, model) =>
  CheckboxGroup(h, {
    value: model.frameworks,
    onChange: (frameworks) => Msg.PickedFrameworks({ frameworks }){{, props}},
    children: (group) =>
      Group(h, { mt: "xs" }).children(
        Checkbox(h, { label: "React", ...group.item("react") }),
        Checkbox(h, { label: "Svelte", ...group.item("svelte") }),
        Checkbox(h, { label: "Angular", ...group.item("ng") }),
        Checkbox(h, { label: "Vue", ...group.item("vue") })
      )
  })
`,
  controls: [
    { prop: "label", type: "string", initialValue: "Select your favorite frameworks/libraries", libraryValue: "" },
    { prop: "description", type: "string", initialValue: "This is anonymous", libraryValue: "" },
    { prop: "error", type: "string", initialValue: "", libraryValue: "" },
    { prop: "withAsterisk", type: "boolean", initialValue: true, libraryValue: false }
  ]
}

export const meta = { centered: true, maxWidth: "100%" }
