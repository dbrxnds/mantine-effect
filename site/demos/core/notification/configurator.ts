import { Box, Notification } from "mantine-effect"
import { type ConfiguratorDemo, type Control, printProps } from "../../../src/doc/Demo.ts"

const controls: ReadonlyArray<Control> = [
  { prop: "loading", type: "boolean", initialValue: false, libraryValue: false },
  { prop: "withCloseButton", type: "boolean", initialValue: true, libraryValue: true },
  { prop: "withBorder", type: "boolean", initialValue: false, libraryValue: false },
  { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
  { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
  { prop: "title", type: "string", initialValue: "We notify you that", libraryValue: "" }
]

export const configurator: ConfiguratorDemo = {
  render: (h, { children, ...props }) =>
    Box(h, { maw: 400, mx: "auto" }).children(Notification(h, props).children(String(children))),
  // The text is the builder's children, not an option: print it there.
  code: (props) =>
    printProps(
      `
import { Notification } from "mantine-effect"

const view = (h) =>
  Notification(h, {{props}}).children(${JSON.stringify(props.children ?? "")})
`,
      controls,
      props
    ),
  controls: [
    ...controls,
    {
      prop: "children",
      type: "string",
      initialValue: "You are now obligated to give a star to Mantine project on GitHub",
      libraryValue: ""
    }
  ]
}

export const meta = { centered: true, dimmed: true }
