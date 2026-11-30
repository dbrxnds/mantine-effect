import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Radio, RadioGroup, type RadioGroupOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedFramework: { value: Schema.String } })

// The group with the controls' options, owning its value as the other demos do.
const RadioGroupConfiguratorDemo = Html.component({
  name: "RadioGroupConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "react" }),
  update: { PickedFramework: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    RadioGroup(h, {
      ...(h.props.input as Partial<RadioGroupOptions<typeof Msg.Type>>),
      name: "favoriteFramework",
      value: model.value,
      onChange: (value) => Msg.PickedFramework({ value }),
      children: (group) =>
        Group(h, { mt: "xs" }).children(
          Radio(h, { label: "React", ...group.item("react") }),
          Radio(h, { label: "Svelte", ...group.item("svelte") }),
          Radio(h, { label: "Angular", ...group.item("ng") }),
          Radio(h, { label: "Vue", ...group.item("vue") })
        )
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => RadioGroupConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Group, Radio, RadioGroup } from "mantine-effect"

const view = (h, model) =>
  RadioGroup(h, {
    value: model.framework,
    onChange: (framework) => Msg.PickedFramework({ framework }),
    name: "favoriteFramework"{{, props}},
    children: (group) =>
      Group(h, { mt: "xs" }).children(
        Radio(h, { label: "React", ...group.item("react") }),
        Radio(h, { label: "Svelte", ...group.item("svelte") }),
        Radio(h, { label: "Angular", ...group.item("ng") }),
        Radio(h, { label: "Vue", ...group.item("vue") })
      )
  })
`,
  controls: [
    { prop: "label", type: "string", initialValue: "Select your favorite framework/library", libraryValue: "" },
    { prop: "description", type: "string", initialValue: "This is anonymous", libraryValue: "" },
    { prop: "error", type: "string", initialValue: "", libraryValue: "" },
    { prop: "withAsterisk", type: "boolean", initialValue: true, libraryValue: false }
  ]
}

export const meta = { centered: true }
