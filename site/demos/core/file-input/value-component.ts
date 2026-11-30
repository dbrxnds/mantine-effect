import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput, Pill, PillGroup } from "mantine-effect"

// The Model keeps what it needs of the chosen files, so it stays plain data.
const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({ ChoseFiles: { files: Schema.Array(ChosenFile) } })

const ValueComponent = <M>(h: Html.H<M>, value: ReadonlyArray<{ readonly name: string }>) =>
  PillGroup(h).children(...value.map((file) => Pill(h).children(file.name)))

export const Demo = Html.component({
  name: "FileInputValueComponentDemo",
  model: Schema.Struct({ files: Schema.Array(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ files: [] }),
  update: ($, message) => Msg.match(message, { ChoseFiles: ({ files }) => $.evolve({ files }) }),
  // FileInput returns Mantine's fragment (the hidden file input and the field); a view returns one node.
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        label: "Upload files",
        placeholder: "Upload files",
        valueComponent: (value) => ValueComponent(h, value),
        multiple: true,
        value: model.files,
        onChange: (files) => Msg.ChoseFiles({ files: files.map((file) => ({ name: file.name })) })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
