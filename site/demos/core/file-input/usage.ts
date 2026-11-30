import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({ ChoseFile: { file: Schema.NullOr(ChosenFile) } })

const FileInputUsage = Html.component({
  name: "FileInputUsageDemo",
  props: Schema.Struct({
    variant: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    label: Schema.String,
    withAsterisk: Schema.Boolean,
    description: Schema.String,
    error: Schema.String
  }),
  model: Schema.Struct({ file: Schema.NullOr(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ file: null }),
  update: ($, message) => Msg.match(message, { ChoseFile: ({ file }) => $.evolve({ file }) }),
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        ...h.props,
        id: "file-input-usage",
        placeholder: "Input placeholder",
        value: model.file,
        onChange: (file) => Msg.ChoseFile({ file: file === null ? null : { name: file.name } })
      })
    )
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    FileInputUsage(h, {
      props: {
        variant: String(props.variant),
        size: String(props.size),
        radius: String(props.radius),
        label: String(props.label ?? ""),
        withAsterisk: props.withAsterisk === true,
        description: String(props.description ?? ""),
        error: String(props.error ?? "")
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"

const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({ ChoseFile: { file: Schema.NullOr(ChosenFile) } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ file: Schema.NullOr(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ file: null }),
  update: ($, message) => Msg.match(message, { ChoseFile: ({ file }) => $.evolve({ file }) }),
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        placeholder: "Input placeholder",
        value: model.file,
        onChange: (file) => Msg.ChoseFile({ file: file === null ? null : { name: file.name } }){{, props}}
      })
    )
})
`,
  controls: [
    { type: "segmented", prop: "variant", data: ["default", "filled", "unstyled"], initialValue: "default", libraryValue: "default" },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: "" },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: "" },
    { type: "string", prop: "error", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
