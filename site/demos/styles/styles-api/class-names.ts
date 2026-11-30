import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineStyles, TextInput } from "mantine-effect"

const css = `
.floating-root {
  position: relative;
  margin-top: 5px;
}
.floating-input {
  border-top: none;
  border-left: none;
  border-right: none;
  border-bottom-width: 2px;
  border-radius: 0;
  padding-left: 0;
  background-color: var(--mantine-color-body);
}
.floating-label {
  position: absolute;
  z-index: 1;
  pointer-events: none;
  top: 7px;
  color: var(--mantine-color-placeholder);
  font-weight: 400;
  font-size: var(--mantine-font-size-sm);
  transition: color 100ms ease, transform 100ms ease, font-size 100ms ease;
}
.floating-label[data-floating] {
  transform: translateY(-20px);
  font-size: var(--mantine-font-size-xs);
  color: var(--mantine-color-text);
}
`

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  FocusedInput: {},
  BlurredInput: {}
})

export const Demo = Html.component({
  name: "StylesApiClassNamesDemo",
  model: Schema.Struct({ value: Schema.String, focused: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "", focused: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      FocusedInput: () => $.evolve({ focused: true }),
      BlurredInput: () => $.evolve({ focused: false })
    }),
  view: (h, model) => {
    const floating = model.focused || model.value.length > 0
    return h.div.children(
      InlineStyles(h, css),
      TextInput(h, {
        label: "Floating label input",
        attributes: { label: { "data-floating": floating ? "true" : undefined } },
        classNames: { root: "floating-root", input: "floating-input", label: "floating-label" },
        value: model.value,
        onChange: (value) => Msg.UpdatedValue({ value }),
        onFocus: Msg.FocusedInput(),
        onBlur: Msg.BlurredInput()
      })
    )
  }
})

export const meta = { maxWidth: 340 }
