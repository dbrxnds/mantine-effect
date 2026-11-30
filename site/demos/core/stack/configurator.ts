import { Button, Stack } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Stack(h, { h: 300, bg: "var(--mantine-color-body)", ...props }).children(
      Button(h, { variant: "default" }).children("1"),
      Button(h, { variant: "default" }).children("2"),
      Button(h, { variant: "default" }).children("3")
    ),
  code: `
import { Button, Stack } from "mantine-effect"

const view = (h) =>
  Stack(h, { h: 300, bg: "var(--mantine-color-body)"{{, props}} }).children(
    Button(h, { variant: "default" }).children("1"),
    Button(h, { variant: "default" }).children("2"),
    Button(h, { variant: "default" }).children("3")
  )
`,
  controls: [
    {
      prop: "align",
      type: "select",
      data: ["stretch", "center", "flex-start", "flex-end"],
      initialValue: "stretch",
      libraryValue: null
    },
    {
      prop: "justify",
      type: "select",
      data: ["center", "flex-start", "flex-end", "space-between", "space-around"],
      initialValue: "center",
      libraryValue: null
    },
    { prop: "gap", type: "size", initialValue: "md", libraryValue: null }
  ]
}

export const meta = { dimmed: true }
