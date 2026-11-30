import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "TabsPullDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "chat" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "chat" }).children("Chat"),
          tabs.tab({ value: "gallery" }).children("Gallery"),
          tabs.tab({ value: "settings" }).children("Settings"),
          tabs.tab({ value: "account", style: { marginLeft: "auto" } }).children("Account")
        )
      ]
    })
})
