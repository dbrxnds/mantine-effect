import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"
import { FileTextIcon } from "#icons"

const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({
  ChoseFirstFile: { file: Schema.NullOr(ChosenFile) },
  ChoseSecondFile: { file: Schema.NullOr(ChosenFile) }
})

export const Demo = Html.component({
  name: "FileInputSectionsDemo",
  model: Schema.Struct({ first: Schema.NullOr(ChosenFile), second: Schema.NullOr(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ first: null, second: null }),
  update: ($, message) =>
    Msg.match(message, {
      ChoseFirstFile: ({ file }) => $.evolve({ first: file }),
      ChoseSecondFile: ({ file }) => $.evolve({ second: file })
    }),
  view: (h, model) => {
    const icon = FileTextIcon(h, { size: 18 })
    return h.div.children(
      ...FileInput(h, {
        id: "cv-left-section",
        leftSection: icon,
        label: "Attach your CV",
        placeholder: "Your CV",
        leftSectionPointerEvents: "none",
        value: model.first,
        onChange: (file) => Msg.ChoseFirstFile({ file: file === null ? null : { name: file.name } })
      }),
      ...FileInput(h, {
        id: "cv-right-section",
        rightSection: icon,
        label: "Attach your CV",
        placeholder: "Your CV",
        rightSectionPointerEvents: "none",
        mt: "md",
        value: model.second,
        onChange: (file) => Msg.ChoseSecondFile({ file: file === null ? null : { name: file.name } })
      })
    )
  }
})

export const meta = { centered: true, maxWidth: 340 }
