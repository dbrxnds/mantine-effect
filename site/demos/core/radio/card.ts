import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Group, InlineStyles, RadioCard, RadioIndicator, Text } from "mantine-effect"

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
  font-family: var(--mantine-font-family-monospace);
  font-weight: bold;
  font-size: var(--mantine-font-size-md);
  line-height: 1.3;
  color: var(--mantine-color-bright);
}
.card-description {
  margin-top: 8px;
  color: var(--mantine-color-dimmed);
  font-size: var(--mantine-font-size-xs);
}
`

const Msg = UiSchema.TaggedEnum({ ClickedCard: {} })

export const Demo = Html.component({
  name: "RadioCardDemo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ClickedCard: ($) => $.evolve({ checked: (checked) => !checked }) },
  view: (h, model) =>
    Box(h).children(
      InlineStyles(h, css),
      RadioCard(h, { className: "card-root", checked: model.checked })
        .on("click", () => Msg.ClickedCard())
        .children(
          Group(h, { wrap: "nowrap", align: "flex-start" }).children(
            RadioIndicator(h, { checked: model.checked }),
            h.div.children(
              Text(h, { className: "card-label" }).children("@mantine/core"),
              Text(h, { className: "card-description" }).children(
                "Core components library: inputs, buttons, overlays, etc."
              )
            )
          )
        )
    )
})

export const meta = { centered: true, maxWidth: 320, defaultExpanded: false }
