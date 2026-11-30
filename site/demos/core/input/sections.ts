import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Input, InputClearButton } from "mantine-effect"
import { AtIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String }, ClickedClear: {} })

export const Demo = Html.component({
  name: "InputSectionsDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "Clear me" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      ClickedClear: () => $.evolve({ value: "" })
    }),
  view: (h, model) =>
    h.div.children(
      Input(h, { placeholder: "Your email", leftSection: AtIcon(h, { size: 16 }) }),
      Input(h, {
        placeholder: "Clearable input",
        value: model.value,
        onChange: (value) => Msg.UpdatedValue({ value }),
        rightSectionPointerEvents: "all",
        mt: "md",
        rightSection: model.value
          ? InputClearButton(h, { "aria-label": "Clear input", onPress: Msg.ClickedClear() })
          : null
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
