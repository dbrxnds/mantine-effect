import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, FileButton, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChoseImage: { name: Schema.NullOr(Schema.String) },
  ClickedReset: {}
})

export const Demo = Html.component({
  name: "FileButtonResetDemo",
  model: Schema.Struct({ file: Schema.NullOr(Schema.String), resetKey: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ file: null, resetKey: 0 }),
  update: {
    ChoseImage: ($, { name }) => $.evolve({ file: name }),
    // A new `resetKey` renders a new, empty file input
    ClickedReset: ($) => $.evolve({ file: null, resetKey: (key) => key + 1 })
  },
  view: (h, model) =>
    h.div.children(
      Group(h, { justify: "center" }).children(
        ...FileButton(h, {
          resetKey: model.resetKey,
          onChange: (file) => Msg.ChoseImage({ name: file?.name ?? null }),
          accept: "image/png,image/jpeg",
          children: (fileButton) => Button(h, { component: fileButton.trigger(h.button) }).children("Upload image")
        }),
        Button(h, { disabled: model.file === null, color: "red", onPress: Msg.ClickedReset() }).children("Reset")
      ),
      model.file !== null && Text(h, { size: "sm", ta: "center", mt: "sm" }).children(`Picked file: ${model.file}`)
    )
})
