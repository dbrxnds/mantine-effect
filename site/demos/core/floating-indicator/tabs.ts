import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FloatingIndicator, InlineStyles, Tabs } from "mantine-effect"

// Demo.module.css
const css = `
.indicator-tabs-list {
  position: relative;
  margin-bottom: var(--mantine-spacing-md);
}

.indicator-tabs-indicator {
  background-color: var(--mantine-color-white);
  border-radius: var(--mantine-radius-md);
  border: 1px solid var(--mantine-color-gray-2);
  box-shadow: var(--mantine-shadow-sm);
}

[data-mantine-color-scheme="dark"] .indicator-tabs-indicator {
  background-color: var(--mantine-color-dark-6);
  border-color: var(--mantine-color-dark-4);
}

.indicator-tabs-tab {
  z-index: 1;
  font-weight: 600;
  transition: color 100ms ease;
  color: var(--mantine-color-gray-7);
}

.indicator-tabs-tab[data-active] {
  color: var(--mantine-color-black);
}

[data-mantine-color-scheme="dark"] .indicator-tabs-tab {
  color: var(--mantine-color-dark-1);
}

[data-mantine-color-scheme="dark"] .indicator-tabs-tab[data-active] {
  color: var(--mantine-color-white);
}
`

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "FloatingIndicatorTabsDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "1" }),
  update: ($, message) => Msg.match(message, { SelectedTab: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Tabs(h, {
        variant: "none",
        value: model.value,
        onChange: (value) => Msg.SelectedTab({ value }),
        view: (tabs) => [
          // The list is the indicator's parent; each tab is found by its `data-tab`.
          FloatingIndicator(h, {
            target: model.value === null ? null : `[data-tab="${model.value}"]`,
            className: "indicator-tabs-indicator",
            view: (indicator) =>
              indicator.parent(tabs.list({ className: "indicator-tabs-list" })).children(
                tabs.tab({ value: "1", className: "indicator-tabs-tab", mod: { tab: "1" } }).children("First tab"),
                tabs.tab({ value: "2", className: "indicator-tabs-tab", mod: { tab: "2" } }).children("Second tab"),
                tabs.tab({ value: "3", className: "indicator-tabs-tab", mod: { tab: "3" } }).children("Third tab"),
                indicator.indicator
              )
          }),
          tabs.panel({ value: "1" }).children("First tab content"),
          tabs.panel({ value: "2" }).children("Second tab content"),
          tabs.panel({ value: "3" }).children("Third tab content")
        ]
      })
    )
})
