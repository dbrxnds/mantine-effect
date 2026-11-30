import { Button, Flex } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Flex(h, { mih: 50, bg: "rgba(0, 0, 0, .3)", ...props }).children(
      Button(h).children("Button 1"),
      Button(h).children("Button 2"),
      Button(h).children("Button 3")
    ),
  code: `
import { Button, Flex } from "mantine-effect"

const view = (h) =>
  Flex(h, { mih: 50, bg: "rgba(0, 0, 0, .3)"{{, props}} }).children(
    Button(h).children("Button 1"),
    Button(h).children("Button 2"),
    Button(h).children("Button 3")
  )
`,
  controls: [
    { prop: "gap", type: "size", initialValue: "md", libraryValue: null },
    {
      prop: "justify",
      type: "select",
      data: ["flex-start", "center", "flex-end"],
      initialValue: "flex-start",
      libraryValue: null
    },
    {
      prop: "align",
      type: "select",
      data: ["flex-start", "center", "flex-end"],
      initialValue: "flex-start",
      libraryValue: null
    },
    {
      prop: "direction",
      type: "select",
      data: ["row", "column", "row-reverse", "column-reverse"],
      initialValue: "row",
      libraryValue: null
    },
    {
      prop: "wrap",
      type: "select",
      data: ["wrap", "nowrap", "wrap-reverse"],
      initialValue: "wrap",
      libraryValue: null
    }
  ]
}
