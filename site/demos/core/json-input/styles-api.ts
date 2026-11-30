import { JsonInput } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "JsonInput",
  render: (h, props) =>
    JsonInput(h, {
      label: "Label",
      placeholder: "JsonInput",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      leftSection: AtIcon(h, { size: 18 }),
      autosize: true,
      ...props
    }),
  code: `
import { JsonInput } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  JsonInput(h, {
    label: "Label",
    placeholder: "JsonInput",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    leftSection: AtIcon(h, { size: 18 }),
    autosize: true{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
