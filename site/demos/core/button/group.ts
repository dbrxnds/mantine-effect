import { Button, ButtonGroup } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ButtonGroup(h, props).children(
      Button(h, { variant: "default" }).children("First"),
      Button(h, { variant: "default" }).children("Second"),
      Button(h, { variant: "default" }).children("Third")
    ),
  code: `
import { Button, ButtonGroup } from "mantine-effect"

const view = (h) =>
  ButtonGroup(h, {{props}}).children(
    Button(h, { variant: "default" }).children("First"),
    Button(h, { variant: "default" }).children("Second"),
    Button(h, { variant: "default" }).children("Third")
  )
`,
  controls: [
    {
      type: "segmented",
      prop: "orientation",
      data: ["horizontal", "vertical"],
      initialValue: "horizontal",
      libraryValue: "horizontal"
    }
  ]
}

export const meta = { centered: true }
