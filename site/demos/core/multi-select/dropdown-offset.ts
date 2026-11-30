import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MultiSelect } from "mantine-effect"

// Mantine's Demo.module.css, which would usually live in a .css file of the app.
const css = `
.multi-select-offset-dropdown {
  border-top-right-radius: 0;
  border-top-left-radius: 0;
  border-color: light-dark(var(--mantine-color-gray-4), var(--mantine-color-dark-4));
  border-top: 0;
}

.multi-select-offset-input {
  transition: none;

  &[data-expanded] {
    border-color: light-dark(var(--mantine-color-gray-4), var(--mantine-color-dark-4));
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
}
`

const classes = { dropdown: "multi-select-offset-dropdown", input: "multi-select-offset-input" }

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectDropdownOffsetDemo",
  model: Schema.Struct({ value: Schema.Array(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: [], opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    h.div.children(
      h.el("style").children(css),
      MultiSelect(h, {
        label: "Your favorite library",
        placeholder: "Pick values",
        data: ["React", "Angular", "Vue", "Svelte"],
        classNames: classes,
        comboboxProps: { position: "bottom", middlewares: { flip: false, shift: false }, offset: 0 },
        value: model.value,
        onChange: (value) => Msg.PickedValues({ value }),
        dropdownOpened: model.opened,
        onDropdownOpen: Msg.RequestedOpen(),
        onDropdownClose: Msg.RequestedClose()
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
