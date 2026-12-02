import { TagsInput } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "TagsInput",
  render: (h, props) =>
    TagsInput(h, {
      ...props,
      dropdownOpened: true,
      // Always open: drawn in place, so it doesn't hide the docs page from screen readers.
      comboboxProps: { withinPortal: false },
      leftSection: AtIcon(h, { size: 18 }),
      withAsterisk: true,
      label: "TagsInput",
      description: "Description",
      placeholder: "TagsInput",
      value: ["First", "Second"],
      data: [
        { group: "Frontend", items: ["React", "Angular"] },
        { group: "Backend", items: ["Node", "Django"] }
      ]
    }),
  code: `
import { TagsInput } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  TagsInput(h, {
    dropdownOpened: true,
    leftSection: AtIcon(h, { size: 18 }),
    withAsterisk: true,
    label: "TagsInput",
    description: "Description",
    placeholder: "TagsInput",
    value: ["First", "Second"],
    data: [
      { group: "Frontend", items: ["React", "Angular"] },
      { group: "Backend", items: ["Node", "Django"] }
    ]{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
