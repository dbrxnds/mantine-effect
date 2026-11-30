import { Input, InputWrapper } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    InputWrapper(h, { ...props, children: Input(h, { placeholder: "Input inside Input.Wrapper" }) }),
  code: `
import { Input, InputWrapper } from "mantine-effect"

const view = (h) =>
  InputWrapper(h, {
    children: Input(h, { placeholder: "Input inside Input.Wrapper" }){{, props}}
  })
`,
  controls: [
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: null },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: null },
    { type: "string", prop: "error", initialValue: "Input error", libraryValue: null },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" }
  ]
}

export const meta = { centered: true, maxWidth: 440 }
