import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, FileButton, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChoseImages: { names: Schema.Array(Schema.String) } })

export const Demo = Html.component({
  name: "FileButtonMultipleDemo",
  model: Schema.Struct({ files: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ files: [] }),
  update: ($, { names }) => $.evolve({ files: names }),
  view: (h, model) =>
    h.div.children(
      Group(h, { justify: "center" }).children(
        ...FileButton(h, {
          onChange: (files) => Msg.ChoseImages({ names: files.map((file) => file.name) }),
          accept: "image/png,image/jpeg",
          multiple: true,
          children: (fileButton) => Button(h, { component: fileButton.trigger(h.button) }).children("Upload image")
        })
      ),
      model.files.length > 0 && Text(h, { size: "sm", mt: "sm" }).children("Picked files:"),
      h.ul.children(...model.files.map((name, index) => h.li.key(String(index)).children(name)))
    )
})
