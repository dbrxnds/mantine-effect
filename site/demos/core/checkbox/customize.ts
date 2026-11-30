import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Checkbox, InlineStyles } from "mantine-effect"

// Demo.module.css
const css = `
.customize-root {
  border: 1px solid light-dark(var(--mantine-color-gray-3), var(--mantine-color-dark-4));
  padding: var(--mantine-spacing-xs) var(--mantine-spacing-sm);
  border-radius: var(--mantine-radius-md);
  font-weight: 600;
  transition: color 100ms ease, background-color 100ms ease, border-color 100ms ease;
  cursor: pointer;
}
.customize-root[data-checked] {
  background-color: var(--mantine-color-blue-filled);
  border-color: var(--mantine-color-blue-filled);
  color: var(--mantine-color-white);
}
.customize-root * {
  pointer-events: none;
  user-select: none;
}
`

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "CheckboxCustomizeDemo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Box(h).children(
      InlineStyles(h, css),
      Checkbox(h, {
        classNames: { root: "customize-root" },
        label: "Checkbox button",
        checked: model.checked,
        onChange: (checked) => Msg.ToggledChecked({ checked })
      })
        // Mantine's `wrapperProps={{ onClick }}`: a click anywhere on the root toggles it.
        .on("click", () => Msg.ToggledChecked({ checked: !model.checked }))
    )
})

export const meta = { centered: true, defaultExpanded: false }
