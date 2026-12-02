import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Combobox",
  render: (h, props) =>
    ComboboxPopover(h, {
      ...props,
      searchable: true,
      searchValue: "",
      dropdownOpened: true,
      value: null,
      nothingFoundMessage: "Nothing found...",
      data: [
        { group: "Frontend", items: ["React", "Angular"] },
        { group: "Backend", items: ["Node.js", "Django"] }
      ],
      // Always open: drawn in place, so it doesn't hide the docs page from screen readers.
      comboboxProps: { middlewares: { flip: false, shift: false }, withinPortal: false },
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children("Select technology")
    }),
  code: `
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const view = (h) =>
  ComboboxPopover(h, {
    searchable: true,
    searchValue: "",
    dropdownOpened: true,
    value: null,
    nothingFoundMessage: "Nothing found...",
    data: [
      { group: "Frontend", items: ["React", "Angular"] },
      { group: "Backend", items: ["Node.js", "Django"] }
    ]{{, props}},
    children: (combobox) =>
      Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
        .children("Select technology")
  })
`
}

export const meta = { centered: true }
