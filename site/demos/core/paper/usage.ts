import { Box, Paper, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Box(h, { p: "md" }).children(
      Paper(h, { maw: 400, mx: "auto", p: "xl", ...props }).children(
        Text(h).children("Paper is the most basic ui component"),
        Text(h).children(
          "Use it to create cards, dropdowns, modals and other components that require background with shadow"
        )
      )
    ),
  code: `
import { Paper, Text } from "mantine-effect"

const view = (h) =>
  Paper(h, { p: "xl"{{, props}} }).children(
    Text(h).children("Paper is the most basic ui component"),
    Text(h).children(
      "Use it to create cards, dropdowns, modals and other components that require background with shadow"
    )
  )
`,
  controls: [
    { prop: "shadow", type: "size", initialValue: "xs", libraryValue: "none" },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "withBorder", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { dimmed: true }
