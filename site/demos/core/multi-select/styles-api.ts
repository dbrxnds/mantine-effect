import { MultiSelect } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "MultiSelect",
  render: (h, props) =>
    MultiSelect(h, {
      ...props,
      dropdownOpened: true,
      leftSection: AtIcon(h, { size: 18 }),
      withAsterisk: true,
      label: "MultiSelect",
      description: "Description",
      placeholder: "MultiSelect",
      value: ["React", "Angular"],
      data: [
        { group: "Frontend", items: ["React", "Angular"] },
        { group: "Backend", items: ["Node", "Django"] }
      ]
    }),
  code: `
import { MultiSelect } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  MultiSelect(h, {
    dropdownOpened: true,
    leftSection: AtIcon(h, { size: 18 }),
    withAsterisk: true,
    label: "MultiSelect",
    description: "Description",
    placeholder: "MultiSelect",
    value: ["React", "Angular"],
    data: [
      { group: "Frontend", items: ["React", "Angular"] },
      { group: "Backend", items: ["Node", "Django"] }
    ]{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
