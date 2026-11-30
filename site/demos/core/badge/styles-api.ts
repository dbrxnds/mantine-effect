import { Badge } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Badge",
  render: (h, props) => {
    const icon = AtIcon(h, { size: 12 })
    return Badge(h, { leftSection: icon, rightSection: icon, ...props }).children("Badge component")
  },
  code: `
import { Badge } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) => {
  const icon = AtIcon(h, { size: 12 })
  return Badge(h, { leftSection: icon, rightSection: icon{{, props}} }).children("Badge component")
}
`
}

export const meta = { centered: true }
