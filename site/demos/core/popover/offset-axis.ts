import { Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Popover(h, {
      width: 200,
      position: props.position,
      opened: true,
      offset: { mainAxis: props.mainAxis, crossAxis: props.crossAxis },
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Popover target"),
        PopoverDropdown(popover).children(
          Text(h, { size: "xs" }).children("Change position and offset to configure dropdown offset relative to target")
        )
      ]
    }),
  code: (props) => `
import { Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"

const view = (h) =>
  Popover(h, {
    width: 200,
    position: "${props.position}",
    opened: true,
    offset: { mainAxis: ${props.mainAxis}, crossAxis: ${props.crossAxis} },
    children: (popover) => [
      Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Popover target"),
      PopoverDropdown(popover).children(
        Text(h, { size: "xs" }).children("Change position and offset to configure dropdown offset relative to target")
      )
    ]
  })
`,
  controls: [
    {
      type: "select",
      prop: "position",
      initialValue: "bottom",
      libraryValue: null,
      data: [
        "top",
        "top-start",
        "top-end",
        "right",
        "right-start",
        "right-end",
        "bottom",
        "bottom-start",
        "bottom-end",
        "left",
        "left-start",
        "left-end"
      ]
    },
    { type: "number", prop: "mainAxis", initialValue: 0, libraryValue: null, min: -50, max: 50 },
    { type: "number", prop: "crossAxis", initialValue: 0, libraryValue: null, min: -50, max: 50 }
  ]
}

export const meta = { centered: true }
