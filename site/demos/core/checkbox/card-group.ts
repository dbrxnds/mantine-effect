import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, CheckboxCard, CheckboxGroup, CheckboxIndicator, Group, InlineStyles, Stack, Text } from "mantine-effect"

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

const data = [
  { name: "mantine/core", description: "Core components library: inputs, buttons, overlays, etc." },
  { name: "mantine/hooks", description: "Collection of reusable hooks for React applications." },
  { name: "mantine/notifications", description: "Notifications system" }
]

const Msg = UiSchema.TaggedEnum({ PickedPackages: { value: Schema.Array(Schema.String) } })

export const Demo = Html.component({
  name: "CheckboxCardGroupDemo",
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: [] }),
  update: { PickedPackages: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h).children(
      InlineStyles(h, css),
      CheckboxGroup(h, {
        value: model.value,
        onChange: (value) => Msg.PickedPackages({ value }),
        label: "Pick packages to install",
        description: "Choose all packages that you will need in your application",
        children: (group) =>
          Stack(h, { pt: "md", gap: "xs" }).children(
            ...data.map((item) => {
              const card = group.item(item.name)
              return CheckboxCard(h, { className: "card-root", ...card }).children(
                Group(h, { wrap: "nowrap", align: "flex-start" }).children(
                  CheckboxIndicator(h, { checked: card.checked }),
                  h.div.children(
                    Text(h, { className: "card-label" }).children(item.name),
                    Text(h, { className: "card-description" }).children(item.description)
                  )
                )
              )
            })
          )
      }),
      Text(h, { fz: "xs", mt: "md" }).children(`CurrentValue: ${model.value.join(", ") || "–"}`)
    )
})

export const meta = { centered: true, maxWidth: 320, defaultExpanded: false }
