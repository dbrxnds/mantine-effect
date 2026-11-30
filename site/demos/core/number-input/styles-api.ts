import { NumberInput } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "NumberInput",
  render: (h, props) =>
    NumberInput(h, {
      label: "Label",
      placeholder: "NumberInput",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      leftSection: AtIcon(h, { size: 18 }),
      ...props
    }),
  code: `
import { NumberInput } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  NumberInput(h, {
    label: "Label",
    placeholder: "NumberInput",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    leftSection: AtIcon(h, { size: 18 }){{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
