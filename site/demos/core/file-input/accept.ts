import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"

// The Model keeps what it needs of the chosen file, so it stays plain data.
const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({ ChoseFile: { file: Schema.NullOr(ChosenFile) } })

export const Demo = Html.component({
  name: "FileInputAcceptDemo",
  model: Schema.Struct({ file: Schema.NullOr(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ file: null }),
  update: ($, message) => Msg.match(message, { ChoseFile: ({ file }) => $.evolve({ file }) }),
  // FileInput returns Mantine's fragment (the hidden file input and the field); a view returns one node.
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        accept: "image/png,image/jpeg",
        label: "Upload files",
        placeholder: "Upload files",
        value: model.file,
        onChange: (file) => Msg.ChoseFile({ file: file === null ? null : { name: file.name } })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
