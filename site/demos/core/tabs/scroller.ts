import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Scroller, Tabs } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "TabsScrollerDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "tab-1" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.value,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabs) => [
        tabs.list().children(
          Scroller(h, {
            children: [
              tabs.tab({ value: "tab-1" }).children("First tab"),
              tabs.tab({ value: "tab-2" }).children("Second tab"),
              tabs.tab({ value: "tab-3" }).children("Third tab"),
              tabs.tab({ value: "tab-4" }).children("Fourth tab"),
              tabs.tab({ value: "tab-5" }).children("Fifth tab"),
              tabs.tab({ value: "tab-6" }).children("Sixth tab"),
              tabs.tab({ value: "tab-7" }).children("Seventh tab"),
              tabs.tab({ value: "tab-8" }).children("Eighth tab"),
              tabs.tab({ value: "tab-9" }).children("Ninth tab"),
              tabs.tab({ value: "tab-10" }).children("Tenth tab")
            ]
          })
        )
      ]
    })
})

export const meta = { maxWidth: 500, centered: true }
