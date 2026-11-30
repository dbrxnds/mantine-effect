import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FloatingIndicator, InlineStyles, Tabs } from "mantine-effect"

// Demo.module.css, with Mantine's `@mixin dark` written out
const css = `
.demo-fi-tabs-list {
  position: relative;
  margin-bottom: var(--mantine-spacing-md);
}

.demo-fi-tabs-indicator {
  background-color: var(--mantine-color-white);
  border-radius: var(--mantine-radius-md);
  border: 1px solid var(--mantine-color-gray-2);
  box-shadow: var(--mantine-shadow-sm);

  [data-mantine-color-scheme="dark"] & {
    background-color: var(--mantine-color-dark-6);
    border-color: var(--mantine-color-dark-4);
  }
}

.demo-fi-tabs-tab {
  z-index: 1;
  font-weight: 600;
  transition: color 100ms ease;
  color: var(--mantine-color-gray-7);

  &[data-active] {
    color: var(--mantine-color-black);
  }

  [data-mantine-color-scheme="dark"] & {
    color: var(--mantine-color-dark-1);

    &[data-active] {
      color: var(--mantine-color-white);
    }
  }
}
`

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

// No refs: the indicator's `target` is a selector, matched inside its `parent` part
export const Demo = Html.component({
  name: "TabsFloatingIndicatorDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "1" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Tabs(h, {
        variant: "none",
        value: model.value,
        onChange: (value) => Msg.SelectedTab({ value }),
        view: (tabs) => [
          FloatingIndicator(h, {
            target: model.value === null ? null : `[data-tab-value="${model.value}"]`,
            className: "demo-fi-tabs-indicator",
            view: (indicator) =>
              indicator.parent(tabs.list({ className: "demo-fi-tabs-list" })).children(
                tabs.tab({ value: "1", className: "demo-fi-tabs-tab", mod: { "tab-value": "1" } }).children("First tab"),
                tabs.tab({ value: "2", className: "demo-fi-tabs-tab", mod: { "tab-value": "2" } }).children("Second tab"),
                tabs.tab({ value: "3", className: "demo-fi-tabs-tab", mod: { "tab-value": "3" } }).children("Third tab"),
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
