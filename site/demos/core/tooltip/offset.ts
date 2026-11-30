import { Button, Tooltip } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Tooltip(h, { label: "Tooltip", opened: true, ...props, children: Button(h).children("Button with tooltip") }),
  code: `
import { Button, Tooltip } from "mantine-effect"

const view = (h) =>
  Tooltip(h, { label: "Tooltip", opened: true{{, props}}, children: Button(h).children("Button with tooltip") })
`,
  controls: [
    {
      type: "select",
      prop: "position",
      initialValue: "top",
      libraryValue: null,
      data: ["top", "right", "bottom", "left", "top-end", "top-start", "right-end", "right-start", "bottom-end", "bottom-start", "left-end", "left-start"]
    },
    { type: "number", prop: "offset", initialValue: 5, libraryValue: null, min: -50, max: 50 }
  ]
}

export const meta = { centered: true }
