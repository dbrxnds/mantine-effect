import { TextInput } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "TextInput",
  render: (h, props) =>
    TextInput(h, {
      label: "Label",
      placeholder: "TextInput",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      leftSection: AtIcon(h, { size: 18 }),
      ...props
    }),
  code: `
import { TextInput } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  TextInput(h, {
    label: "Label",
    placeholder: "TextInput",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    leftSection: AtIcon(h, { size: 18 }){{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
