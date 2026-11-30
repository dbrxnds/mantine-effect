import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Switch } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledLoading: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "ButtonLoadingDemo",
  model: Schema.Struct({ loading: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ loading: false }),
  update: ($, { checked }) => $.evolve({ loading: checked }),
  view: (h, model) =>
    h.div.children(
      // A `key` animates the loader in and out
      Group(h).children(
        Button(h, { key: "filled", loading: model.loading }).children("Filled button"),
        Button(h, { key: "light", variant: "light", loading: model.loading }).children("Light button"),
        Button(h, { key: "outline", variant: "outline", loading: model.loading }).children("Outline button")
      ),
      Switch(h, {
        checked: model.loading,
        onChange: (checked) => Msg.ToggledLoading({ checked }),
        label: "Loading state",
        mt: "md"
      })
    )
})

export const meta = { centered: true }
