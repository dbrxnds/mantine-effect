import { Pill, PillGroup, PillsInput, PillsInputField } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    PillsInput(h, {
      ...props,
      children: (pillsInput) =>
        PillGroup(h).children(
          Pill(h).children("React"),
          Pill(h).children("Vue"),
          Pill(h).children("Svelte"),
          PillsInputField(h, { pillsInput, placeholder: "Enter tags" })
        )
    }),
  code: `
import { Pill, PillGroup, PillsInput, PillsInputField } from "mantine-effect"

const view = (h) =>
  PillsInput(h, {
    children: (pillsInput) =>
      PillGroup(h).children(
        Pill(h).children("React"),
        Pill(h).children("Vue"),
        Pill(h).children("Svelte"),
        PillsInputField(h, { pillsInput, placeholder: "Enter tags" })
      ){{, props}}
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

export const meta = { centered: true, maxWidth: 440 }
