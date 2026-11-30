import { Radio, RadioGroup } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    RadioGroup(h, {
      name: "demo",
      value: "react",
      children: (group) => Radio(h, { ...group.item("react"), ...props })
    }),
  code: `
import { Radio } from "mantine-effect"

const view = (h) => Radio(h, { checked: true{{, props}} })
`,
  controls: [
    {
      prop: "labelPosition",
      type: "segmented",
      data: [{ value: "right", label: "Right" }, { value: "left", label: "Left" }],
      initialValue: "right",
      libraryValue: "right"
    },
    { prop: "label", type: "string", initialValue: "I cannot be unchecked", libraryValue: "" },
    { prop: "description", type: "string", initialValue: "", libraryValue: "" },
    { prop: "error", type: "string", initialValue: "", libraryValue: "" },
    { prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    {
      prop: "variant",
      type: "select",
      data: [{ value: "filled", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "light", label: "Light" }],
      initialValue: "filled",
      libraryValue: "filled"
    }
  ]
}

export const meta = { centered: true }
