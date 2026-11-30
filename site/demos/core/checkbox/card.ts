import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, CheckboxCard, CheckboxIndicator, Group, InlineStyles, Text } from "mantine-effect"

// Demo.module.css
const css = `
.card-root {
  position: relative;
  padding: var(--mantine-spacing-md);
  transition: border-color 150ms ease;
}
.card-root[data-checked] {
  border-color: var(--mantine-primary-color-filled);
}
@media (hover: hover) {
  [data-mantine-color-scheme="light"] .card-root:hover { background-color: var(--mantine-color-gray-0); }
  [data-mantine-color-scheme="dark"] .card-root:hover { background-color: var(--mantine-color-dark-6); }
}
@media (hover: none) {
  [data-mantine-color-scheme="light"] .card-root:active { background-color: var(--mantine-color-gray-0); }
  [data-mantine-color-scheme="dark"] .card-root:active { background-color: var(--mantine-color-dark-6); }
}
.card-label {
  font-weight: 600;
  font-size: var(--mantine-font-size-sm);
  line-height: 1.3;
  color: var(--mantine-color-bright);
}
.card-description {
  margin-top: 4px;
  color: var(--mantine-color-dimmed);
  font-size: var(--mantine-font-size-xs);
}
`

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "CheckboxCardDemo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Box(h).children(
      InlineStyles(h, css),
      CheckboxCard(h, {
        className: "card-root",
        checked: model.checked,
        onChange: (checked) => Msg.ToggledChecked({ checked })
      }).children(
        Group(h, { wrap: "nowrap", align: "flex-start" }).children(
          CheckboxIndicator(h, { checked: model.checked }),
          h.div.children(
            Text(h, { className: "card-label" }).children("mantine/core"),
            Text(h, { className: "card-description" }).children(
              "Core components library: inputs, buttons, overlays, etc."
            )
          )
        )
      )
    )
})

export const meta = { centered: true, maxWidth: 320, defaultExpanded: false }
