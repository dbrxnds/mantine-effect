import { Button, Tooltip } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Tooltip(h, {
      position: props.position,
      opened: true,
      label: "Tooltip",
      offset: { mainAxis: props.mainAxis, crossAxis: props.crossAxis },
      children: Button(h).children("Button with tooltip")
    }),
  code: (props) => `
import { Button, Tooltip } from "mantine-effect"

const view = (h) =>
  Tooltip(h, {
    position: "${props.position}",
    opened: true,
    label: "Tooltip",
    offset: { mainAxis: ${props.mainAxis}, crossAxis: ${props.crossAxis} },
    children: Button(h).children("Button with tooltip")
  })
`,
  controls: [
    {
      type: "select",
      prop: "position",
      initialValue: "top",
      libraryValue: null,
      data: ["top", "right", "bottom", "left", "top-end", "top-start", "right-end", "right-start", "bottom-end", "bottom-start", "left-end", "left-start"]
    },
    { type: "number", prop: "mainAxis", initialValue: 5, libraryValue: null, min: -50, max: 50 },
    { type: "number", prop: "crossAxis", initialValue: 0, libraryValue: null, min: -50, max: 50 }
  ]
}

export const meta = { centered: true }
