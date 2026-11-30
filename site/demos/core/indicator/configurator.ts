import { Avatar, Indicator } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Indicator(h, props).children(
      Avatar(h, { size: "lg", radius: "sm", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png" })
    ),
  code: `
import { Avatar, Indicator } from "mantine-effect"

const view = (h) =>
  Indicator(h, {{props}}).children(
    Avatar(h, {
      size: "lg",
      radius: "sm",
      src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png"
    })
  )
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    {
      prop: "position",
      type: "select",
      data: [
        "top-start",
        "top-center",
        "top-end",
        "middle-start",
        "middle-center",
        "middle-end",
        "bottom-start",
        "bottom-center",
        "bottom-end"
      ],
      initialValue: "top-end",
      libraryValue: "top-end"
    },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" },
    { prop: "size", type: "number", initialValue: 10, libraryValue: 10, step: 1, min: 6, max: 30 },
    { prop: "disabled", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "withBorder", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "processing", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
