import { createMantine, type MantineColorShade } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const { Button, Group } = createMantine({ primaryShade: props.primaryShade as MantineColorShade })
    return Group(h).children(
      Button(h).children("Filled"),
      Button(h, { variant: "light" }).children("Light"),
      Button(h, { variant: "outline" }).children("Outline")
    )
  },
  code: (props) => `
import { createMantine } from "mantine-effect"

const mantine = createMantine({ primaryShade: ${props.primaryShade} })
const { Button, Group } = mantine

// Once, near the root: MantineStyles(h, mantine.css)
const view = (h) =>
  Group(h).children(
    Button(h).children("Filled"),
    Button(h, { variant: "light" }).children("Light"),
    Button(h, { variant: "outline" }).children("Outline")
  )
`,
  controls: [{ type: "number", prop: "primaryShade", initialValue: 6, libraryValue: null, min: 0, max: 9 }]
}

export const meta = { centered: true }
