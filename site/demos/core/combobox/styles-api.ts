import {
  Combobox,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxFooter,
  ComboboxGroup,
  ComboboxHeader,
  ComboboxOption,
  ComboboxOptions,
  ComboboxSearch,
  ComboboxTarget,
  InputBase,
  InputPlaceholder
} from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

const items = [
  { value: "1", label: "First", group: "First group" },
  { value: "2", label: "Second", group: "First group" },
  { value: "3", label: "Third", group: "Second group" },
  { value: "4", label: "Fourth", group: "Second group" }
]

export const stylesApi: StylesApiDemo = {
  component: "Combobox",
  render: (h, props) =>
    Combobox(h, {
      ...props,
      opened: true,
      items,
      middlewares: { flip: false, shift: false },
      targetType: "button",
      view: (combobox) => [
        InputBase(h, {
          component: ComboboxTarget(combobox, h.button),
          type: "button",
          pointer: true,
          w: 300,
          children: InputPlaceholder(h).children("Pick value")
        }),
        ComboboxDropdown(combobox).children(
          ComboboxHeader(combobox).children("Combobox header"),
          ComboboxSearch(combobox, { placeholder: "Search input" }),
          ComboboxOptions(combobox).children(
            ComboboxGroup(combobox, { label: "First group" }).children(
              ComboboxOption(combobox, { value: "1" }).children("First"),
              ComboboxOption(combobox, { value: "2" }).children("Second")
            ),
            ComboboxGroup(combobox, { label: "Second group" }).children(
              ComboboxOption(combobox, { value: "3" }).children("Third"),
              ComboboxOption(combobox, { value: "4" }).children("Fourth")
            ),
            ComboboxGroup(combobox, { label: "Third group" }).children(
              ComboboxEmpty(combobox).children("Nothing found in this group...")
            )
          ),
          ComboboxFooter(combobox).children("Combobox footer")
        )
      ]
    }),
  code: `
import {
  Combobox,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxFooter,
  ComboboxGroup,
  ComboboxHeader,
  ComboboxOption,
  ComboboxOptions,
  ComboboxSearch,
  ComboboxTarget,
  InputBase,
  InputPlaceholder
} from "mantine-effect"

const items = [
  { value: "1", label: "First", group: "First group" },
  { value: "2", label: "Second", group: "First group" },
  { value: "3", label: "Third", group: "Second group" },
  { value: "4", label: "Fourth", group: "Second group" }
]

const view = (h) =>
  Combobox(h, {
    opened: true,
    items,
    targetType: "button"{{, props}},
    view: (combobox) => [
      InputBase(h, {
        component: ComboboxTarget(combobox, h.button),
        type: "button",
        pointer: true,
        w: 300,
        children: InputPlaceholder(h).children("Pick value")
      }),
      ComboboxDropdown(combobox).children(
        ComboboxHeader(combobox).children("Combobox header"),
        ComboboxSearch(combobox, { placeholder: "Search input" }),
        ComboboxOptions(combobox).children(
          ComboboxGroup(combobox, { label: "First group" }).children(
            ComboboxOption(combobox, { value: "1" }).children("First"),
            ComboboxOption(combobox, { value: "2" }).children("Second")
          ),
          ComboboxGroup(combobox, { label: "Second group" }).children(
            ComboboxOption(combobox, { value: "3" }).children("Third"),
            ComboboxOption(combobox, { value: "4" }).children("Fourth")
          ),
          ComboboxGroup(combobox, { label: "Third group" }).children(
            ComboboxEmpty(combobox).children("Nothing found in this group...")
          )
        ),
        ComboboxFooter(combobox).children("Combobox footer")
      )
    ]
  })
`
}
