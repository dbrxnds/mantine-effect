import { Alert } from "mantine-effect"
import { InfoIcon } from "#icons"
import { type Control, type ConfiguratorDemo, printProps } from "../../../src/doc/Demo.ts"

const controls: ReadonlyArray<Control> = [
  {
    type: "select",
    prop: "variant",
    initialValue: "light",
    libraryValue: "filled",
    data: ["filled", "light", "outline", "transparent", "white", "default"]
  },
  { type: "color", prop: "color", initialValue: "blue", libraryValue: null },
  { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
  { type: "boolean", prop: "withCloseButton", initialValue: false, libraryValue: false },
  { type: "string", prop: "title", initialValue: "Alert title", libraryValue: null }
]

const children =
  "Lorem ipsum dolor sit, amet consectetur adipisicing elit. AtIcon officiis, quae tempore necessitatibus placeat saepe."

export const configurator: ConfiguratorDemo = {
  render: (h, { children, ...props }) => Alert(h, { icon: InfoIcon(h), ...props }).children(String(children)),
  // The text is the builder's children, not an option: print it there.
  code: (props) =>
    printProps(
      `
import { Alert } from "mantine-effect"
import { InfoIcon } from "#icons"

const view = (h) => {
  const icon = InfoIcon(h)
  return Alert(h, { icon{{, props}} }).children(
    ${JSON.stringify(props.children ?? "")}
  )
}
`,
      controls,
      props
    ),
  controls: [...controls, { type: "string", prop: "children", initialValue: children, libraryValue: null }]
}

export const meta = { centered: true, maxWidth: 400 }
