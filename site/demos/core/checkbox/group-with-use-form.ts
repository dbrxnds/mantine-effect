import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Checkbox, CheckboxGroup, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedFrameworks: { frameworks: Schema.Array(Schema.String) },
  ClickedSubmit: {}
})

const validate = (frameworks: ReadonlyArray<string>) =>
  frameworks.length >= 1 ? null : "Select at least one framework"

export const Demo = Html.component({
  name: "CheckboxGroupWithUseFormDemo",
  model: Schema.Struct({ frameworks: Schema.Array(Schema.String), error: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ frameworks: [], error: null }),
  update: {
    PickedFrameworks: ($, { frameworks }) =>
      $.evolve({ frameworks, error: $.model.error === null ? null : validate(frameworks) }),
    ClickedSubmit: ($) => $.evolve({ error: validate($.model.frameworks) })
  },
  view: (h, model) =>
    Box(h).children(
      CheckboxGroup(h, {
        label: "Select your favorite frameworks/libraries",
        withAsterisk: true,
        value: model.frameworks,
        error: model.error ?? undefined,
        onChange: (frameworks) => Msg.PickedFrameworks({ frameworks }),
        children: (group) =>
          Group(h, { my: 5 }).children(
            Checkbox(h, { label: "React", ...group.item("react") }),
            Checkbox(h, { label: "Svelte", ...group.item("svelte") }),
            Checkbox(h, { label: "Angular", ...group.item("ng") }),
            Checkbox(h, { label: "Vue", ...group.item("vue") })
          )
      }),
      Button(h, { mt: "md", onPress: Msg.ClickedSubmit() }).children("Submit")
    )
})
