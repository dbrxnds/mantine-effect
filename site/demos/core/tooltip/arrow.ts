import { Button, Tooltip } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Tooltip(h, {
      label: "Tooltip",
      withArrow: true,
      opened: true,
      position: "top-start",
      ...props,
      children: Button(h).children("Button with tooltip")
    }),
  code: `
import { Button, Tooltip } from "mantine-effect"

const view = (h) =>
  Tooltip(h, {
    label: "Tooltip",
    withArrow: true,
    opened: true,
    position: "top-start"{{, props}},
    children: Button(h).children("Button with tooltip")
  })
`,
  controls: [
    {
      type: "segmented",
      prop: "arrowPosition",
      initialValue: "center",
      libraryValue: "side",
      data: ["center", "side", "merge"]
    },
    { type: "number", prop: "arrowOffset", initialValue: 10, libraryValue: null, min: 5, max: 50 },
    { type: "number", prop: "arrowSize", initialValue: 4, libraryValue: null, min: 2, max: 8 },
    { type: "number", prop: "arrowRadius", initialValue: 0, libraryValue: 0, min: 0, max: 10 }
  ]
}

export const meta = { centered: true }
