import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Group, InlineStyles, RadioCard, RadioGroup, RadioIndicator, Stack, Text } from "mantine-effect"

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

const data = [
  { name: "@mantine/core", description: "Core components library: inputs, buttons, overlays, etc." },
  { name: "@mantine/hooks", description: "Collection of reusable hooks for React applications." },
  { name: "@mantine/notifications", description: "Notifications system" }
]

const Msg = UiSchema.TaggedEnum({ PickedPackage: { value: Schema.String } })

export const Demo = Html.component({
  name: "RadioCardGroupDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: null }),
  update: { PickedPackage: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h).children(
      InlineStyles(h, css),
      RadioGroup(h, {
        value: model.value,
        onChange: (value) => Msg.PickedPackage({ value }),
        label: "Pick one package to install",
        description: "Choose a package that you will need in your application",
        children: (group) =>
          Stack(h, { pt: "md", gap: "xs" }).children(
            ...data.map((item) => {
              const card = group.item(item.name)
              return RadioCard(h, { className: "card-root", ...card }).children(
                Group(h, { wrap: "nowrap", align: "flex-start" }).children(
                  RadioIndicator(h, { checked: card.checked }),
                  h.div.children(
                    Text(h, { className: "card-label" }).children(item.name),
                    Text(h, { className: "card-description" }).children(item.description)
                  )
                )
              )
            })
          )
      }),
      Text(h, { fz: "xs", mt: "md" }).children(`CurrentValue: ${model.value || "–"}`)
    )
})

export const meta = { centered: true, maxWidth: 320, defaultExpanded: false }
