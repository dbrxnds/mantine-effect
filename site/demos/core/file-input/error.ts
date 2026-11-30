import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"

const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({
  ChoseFirstFile: { file: Schema.NullOr(ChosenFile) },
  ChoseSecondFile: { file: Schema.NullOr(ChosenFile) }
})

export const Demo = Html.component({
  name: "FileInputErrorDemo",
  model: Schema.Struct({ first: Schema.NullOr(ChosenFile), second: Schema.NullOr(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ first: null, second: null }),
  update: ($, message) =>
    Msg.match(message, {
      ChoseFirstFile: ({ file }) => $.evolve({ first: file }),
      ChoseSecondFile: ({ file }) => $.evolve({ second: file })
    }),
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        label: "Boolean error",
        placeholder: "Boolean error",
        error: true,
        value: model.first,
        onChange: (file) => Msg.ChoseFirstFile({ file: file === null ? null : { name: file.name } })
      }),
      ...FileInput(h, {
        mt: "md",
        label: "With error message",
        placeholder: "With error message",
        error: "Invalid name",
        value: model.second,
        onChange: (file) => Msg.ChoseSecondFile({ file: file === null ? null : { name: file.name } })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
