import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

// Mantine's `pt="xs"` on the panels
const panelStyle = { paddingTop: "var(--mantine-spacing-xs)" }

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "TabsKeyboardActivationDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "chat" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      activateTabWithKeyboard: false,
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "chat" }).children("Chat"),
          tabs.tab({ value: "gallery" }).children("Gallery"),
          tabs.tab({ value: "account" }).children("Account")
        ),
        tabs.panel({ value: "chat", style: panelStyle }).children("Chat panel"),
        tabs.panel({ value: "gallery", style: panelStyle }).children("Gallery panel"),
        tabs.panel({ value: "account", style: panelStyle }).children("Account panel")
      ]
    })
})
