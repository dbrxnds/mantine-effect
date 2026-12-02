import { Select } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Select",
  render: (h, props) =>
    Select(h, {
      ...props,
      dropdownOpened: true,
      // Always open: drawn in place, so it doesn't hide the docs page from screen readers.
      comboboxProps: { withinPortal: false },
      leftSection: AtIcon(h, { size: 18 }),
      withAsterisk: true,
      label: "Select",
      description: "Description",
      placeholder: "Select",
      value: null,
      data: [
        { group: "Frontend", items: ["React", "Angular"] },
        { group: "Backend", items: ["Node", "Django"] }
      ]
    }),
  code: `
import { Select } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  Select(h, {
    dropdownOpened: true,
    leftSection: AtIcon(h, { size: 18 }),
    withAsterisk: true,
    label: "Select",
    description: "Description",
    placeholder: "Select",
    value: null,
    data: [
      { group: "Frontend", items: ["React", "Angular"] },
      { group: "Backend", items: ["Node", "Django"] }
    ]{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
