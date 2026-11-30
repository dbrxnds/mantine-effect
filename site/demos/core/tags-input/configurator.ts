import { TagsInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    TagsInput(h, {
      ...props,
      placeholder: "TagsInput placeholder",
      value: ["First", "Second"],
      data: ["React", "Angular", "Vue", "Svelte"],
      dropdownOpened: false
    }),
  code: `
import { TagsInput } from "mantine-effect"

const view = (h) =>
  TagsInput(h, {
    placeholder: "TagsInput placeholder",
    value: ["First", "Second"],
    data: ["React", "Angular", "Vue", "Svelte"],
    dropdownOpened: false{{, props}}
  })
`,
  controls: [
    {
      type: "segmented",
      prop: "variant",
      data: ["default", "filled", "unstyled"],
      initialValue: "default",
      libraryValue: "default"
    },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: "" },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: "" },
    { type: "string", prop: "error", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
