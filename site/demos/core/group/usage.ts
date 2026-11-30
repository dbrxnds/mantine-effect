import { Button, Group } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Group(h, props).children(
      Button(h, { variant: "default" }).children("First"),
      Button(h, { variant: "default" }).children("Second"),
      Button(h, { variant: "default" }).children("Third")
    ),
  code: `
import { Button, Group } from "mantine-effect"

const view = (h) =>
  Group(h, {{props}}).children(
    Button(h, { variant: "default" }).children("First"),
    Button(h, { variant: "default" }).children("Second"),
    Button(h, { variant: "default" }).children("Third")
  )
`,
  controls: [
    {
      type: "select",
      prop: "justify",
      data: ["flex-start", "center", "space-between", "flex-end"],
      initialValue: "flex-start",
      libraryValue: "flex-start"
    },
    { type: "size", prop: "gap", initialValue: "md", libraryValue: "md" },
    { type: "boolean", prop: "grow", initialValue: false, libraryValue: false }
  ]
}
