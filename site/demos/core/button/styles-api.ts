import { Button } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Button",
  render: (h, props) => Button(h, { leftSection: AtIcon(h, { size: 16 }), ...props }).children("Your email"),
  code: `
import { Button } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) => Button(h, { leftSection: AtIcon(h, { size: 16 }){{, props}} }).children("Your email")
`
}

export const meta = { centered: true }
