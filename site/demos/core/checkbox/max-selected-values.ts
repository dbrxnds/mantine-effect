import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox, CheckboxGroup, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedFrameworks: { frameworks: Schema.Array(Schema.String) } })

export const Demo = Html.component({
  name: "CheckboxMaxSelectedValuesDemo",
  model: Schema.Struct({ frameworks: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ frameworks: ["react"] }),
  update: { PickedFrameworks: ($, { frameworks }) => $.evolve({ frameworks }) },
  view: (h, model) =>
    CheckboxGroup(h, {
      value: model.frameworks,
      onChange: (frameworks) => Msg.PickedFrameworks({ frameworks }),
      maxSelectedValues: 2,
      children: (group) =>
        Group(h).children(
          Checkbox(h, { label: "React", ...group.item("react") }),
          Checkbox(h, { label: "Svelte", ...group.item("svelte") }),
          Checkbox(h, { label: "Angular", ...group.item("ng") }),
          Checkbox(h, { label: "Vue", ...group.item("vue") })
        )
    })
})
