import { Input } from "mantine-effect"
import { AtIcon, CaretDownIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Input",
  render: (h, props) => {
    const at = AtIcon(h, { size: 16 })
    const chevron = CaretDownIcon(h, { size: 16 })
    return Input(h, { placeholder: "Input component", leftSection: at, rightSection: chevron, ...props })
  },
  code: `
import { Input } from "mantine-effect"
import { AtIcon, CaretDownIcon } from "#icons"

const view = (h) => {
  const at = AtIcon(h, { size: 16 })
  const chevron = CaretDownIcon(h, { size: 16 })
  return Input(h, { placeholder: "Input component", leftSection: at, rightSection: chevron{{, props}} })
}
`
}

export const meta = { centered: true, maxWidth: 340 }
