import { FileInput } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "FileInput",
  render: (h, props) =>
    FileInput(h, {
      label: "Label",
      placeholder: "FileInput",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      leftSection: AtIcon(h, { size: 18 }),
      ...props
    }),
  code: `
import { FileInput } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  FileInput(h, {
    label: "Label",
    placeholder: "FileInput",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    leftSection: AtIcon(h, { size: 18 }){{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
