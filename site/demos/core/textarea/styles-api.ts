import { Textarea } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Textarea",
  render: (h, props) =>
    Textarea(h, {
      label: "Label",
      placeholder: "Textarea",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      leftSection: AtIcon(h, { size: 18 }),
      autosize: true,
      ...props
    }),
  code: `
import { Textarea } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  Textarea(h, {
    label: "Label",
    placeholder: "Textarea",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    leftSection: AtIcon(h, { size: 18 }),
    autosize: true{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
