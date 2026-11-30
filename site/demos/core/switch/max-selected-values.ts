import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Switch, SwitchGroup } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedFrameworks: { frameworks: Schema.Array(Schema.String) } })

export const Demo = Html.component({
  name: "SwitchMaxSelectedValuesDemo",
  model: Schema.Struct({ frameworks: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ frameworks: ["react"] }),
  update: { PickedFrameworks: ($, { frameworks }) => $.evolve({ frameworks }) },
  view: (h, model) =>
    SwitchGroup(h, {
      value: model.frameworks,
      onChange: (frameworks) => Msg.PickedFrameworks({ frameworks }),
      maxSelectedValues: 2,
      children: (group) =>
        Group(h).children(
          Switch(h, { label: "React", ...group.item("react") }),
          Switch(h, { label: "Svelte", ...group.item("svelte") }),
          Switch(h, { label: "Angular", ...group.item("ng") }),
          Switch(h, { label: "Vue", ...group.item("vue") })
        )
    })
})
