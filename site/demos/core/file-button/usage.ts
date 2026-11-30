import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, FileButton, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChoseImage: { name: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "FileButtonUsageDemo",
  model: Schema.Struct({ file: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ file: null }),
  update: ($, { name }) => $.evolve({ file: name }),
  view: (h, model) =>
    h.div.children(
      Group(h, { justify: "center" }).children(
        ...FileButton(h, {
          onChange: (file) => Msg.ChoseImage({ name: file?.name ?? null }),
          accept: "image/png,image/jpeg",
          children: (fileButton) => Button(h, { component: fileButton.trigger(h.button) }).children("Upload image")
        })
      ),
      model.file !== null && Text(h, { size: "sm", ta: "center", mt: "sm" }).children(`Picked file: ${model.file}`)
    )
})
