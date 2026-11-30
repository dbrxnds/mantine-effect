import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "UnstyledUnstyledDemo",
  model: Schema.Struct({ tab: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ tab: "chat" }),
  update: ($, message) => Msg.match(message, { SelectedTab: ({ value }) => $.evolve({ tab: value }) }),
  view: (h, model) =>
    Tabs(h, {
      value: model.tab,
      onChange: (value) => Msg.SelectedTab({ value }),
      unstyled: true,
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "chat" }).children("Chat"),
          tabs.tab({ value: "gallery" }).children("Gallery"),
          tabs.tab({ value: "account" }).children("Account")
        ),
        tabs.panel({ value: "chat" }).children("Chat panel"),
        tabs.panel({ value: "gallery" }).children("Gallery panel"),
        tabs.panel({ value: "account" }).children("Account panel")
      ]
    })
})
