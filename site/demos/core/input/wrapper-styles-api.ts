import { Input, InputWrapper } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "InputWrapper",
  render: (h, props) =>
    InputWrapper(h, {
      label: "Input label",
      description: "Input description",
      error: "Input error",
      withAsterisk: true,
      children: Input(h, { placeholder: "Input" }),
      ...props
    }),
  code: `
import { Input, InputWrapper } from "mantine-effect"

const view = (h) =>
  InputWrapper(h, {
    label: "Input label",
    description: "Input description",
    error: "Input error",
    withAsterisk: true,
    children: Input(h, { placeholder: "Input" }){{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
