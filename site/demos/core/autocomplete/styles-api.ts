import { Autocomplete } from "mantine-effect"
import { AtIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Autocomplete",
  render: (h, props) =>
    Autocomplete(h, {
      ...props,
      dropdownOpened: true,
      // Always open: drawn in place, so it doesn't hide the docs page from screen readers.
      comboboxProps: { withinPortal: false },
      leftSection: AtIcon(h, { size: 18 }),
      withAsterisk: true,
      label: "Autocomplete",
      description: "Description",
      placeholder: "Autocomplete",
      value: "",
      data: [
        { group: "Frontend", items: ["React", "Angular"] },
        { group: "Backend", items: ["Node", "Django"] }
      ]
    }),
  code: `
import { Autocomplete } from "mantine-effect"
import { AtIcon } from "#icons"

const view = (h) =>
  Autocomplete(h, {
    dropdownOpened: true,
    leftSection: AtIcon(h, { size: 18 }),
    withAsterisk: true,
    label: "Autocomplete",
    description: "Description",
    placeholder: "Autocomplete",
    value: "",
    data: [
      { group: "Frontend", items: ["React", "Angular"] },
      { group: "Backend", items: ["Node", "Django"] }
    ]{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
