import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Scroller, Tabs } from "mantine-effect"

const tabs = [
  { value: "tab-1", label: "First tab" },
  { value: "tab-2", label: "Second tab" },
  { value: "tab-3", label: "Third tab" },
  { value: "tab-4", label: "Fourth tab" },
  { value: "tab-5", label: "Fifth tab" },
  { value: "tab-6", label: "Sixth tab" },
  { value: "tab-7", label: "Seventh tab" },
  { value: "tab-8", label: "Eighth tab" },
  { value: "tab-9", label: "Ninth tab" },
  { value: "tab-10", label: "Tenth tab" }
]

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "ScrollerTabsDemo",
  model: Schema.Struct({ tab: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ tab: "tab-1" }),
  update: { SelectedTab: ($, { value }) => $.evolve({ tab: value }) },
  view: (h, model) =>
    Tabs(h, {
      value: model.tab,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabsParts) =>
        tabsParts.list().children(
          Scroller(h, {
            children: tabs.map((tab) => tabsParts.tab({ value: tab.value }).children(tab.label))
          })
        )
    })
})

export const meta = { maxWidth: 500, centered: true }
