import { Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Popover(h, {
      width: 200,
      opened: true,
      position: "bottom-start",
      withArrow: true,
      ...props,
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Target element"),
        PopoverDropdown(popover).children(
          Text(h, { size: "xs" }).children("Arrow position can be changed for *-start and *-end positions")
        )
      ]
    }),
  code: `
import { Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"

const view = (h) =>
  Popover(h, {
    width: 200,
    opened: true,
    position: "bottom-start",
    withArrow: true{{, props}},
    children: (popover) => [
      Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Target element"),
      PopoverDropdown(popover).children(
        Text(h, { size: "xs" }).children("Arrow position can be changed for *-start and *-end positions")
      )
    ]
  })
`,
  controls: [
    { type: "segmented", prop: "arrowPosition", initialValue: "center", libraryValue: "side", data: ["center", "side"] },
    { type: "number", prop: "arrowOffset", initialValue: 10, libraryValue: 5, min: 5, max: 50 },
    { type: "number", prop: "arrowSize", initialValue: 7, libraryValue: 7, min: 5, max: 12 },
    { type: "number", prop: "arrowRadius", initialValue: 0, libraryValue: 0, min: 0, max: 10 }
  ]
}

export const meta = { centered: true }
