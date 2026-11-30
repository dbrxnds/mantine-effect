import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput, Stack } from "mantine-effect"
import { CaretDownIcon } from "#icons"

const ChosenFile = Schema.Struct({ name: Schema.String })
const Mode = Schema.Literals(["both", "rightSection", "clear"])

const Msg = UiSchema.TaggedEnum({ ChoseFile: { mode: Mode, file: Schema.NullOr(ChosenFile) } })

export const Demo = Html.component({
  name: "FileInputClearSectionModeDemo",
  model: Schema.Struct({
    both: Schema.NullOr(ChosenFile),
    rightSection: Schema.NullOr(ChosenFile),
    clear: Schema.NullOr(ChosenFile)
  }),
  message: Msg
}).make({
  init: () => ({ both: null, rightSection: null, clear: null }),
  update: ($, message) => Msg.match(message, { ChoseFile: ({ mode, file }) => ({ ...$.model, [mode]: file }) }),
  view: (h, model) => {
    const input = (mode: typeof Mode.Type, label: string) =>
      FileInput(h, {
        label,
        placeholder: "Pick file",
        clearable: true,
        rightSection: CaretDownIcon(h, { size: 16 }),
        clearSectionMode: mode,
        value: model[mode],
        onChange: (file) => Msg.ChoseFile({ mode, file: file === null ? null : { name: file.name } })
      })
    return Stack(h).children(
      ...input("both", "clearSectionMode='both' (default)"),
      ...input("rightSection", "clearSectionMode='rightSection'"),
      ...input("clear", "clearSectionMode='clear'")
    )
  }
})

export const meta = { centered: true, maxWidth: 340 }
