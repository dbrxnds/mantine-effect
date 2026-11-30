import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Box,
  Button,
  Combobox,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxOption,
  ComboboxOptions,
  ComboboxSearch,
  ComboboxTarget,
  Text
} from "mantine-effect"

const groceries = ["🍎 Apples", "🍌 Bananas", "🥦 Broccoli", "🥕 Carrots", "🍫 Chocolate"]

const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String },
  UpdatedSearch: { search: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxButtonSearchDemo",
  model: Schema.Struct({ opened: Schema.Boolean, selectedItem: Schema.NullOr(Schema.String), search: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, selectedItem: null, search: "" }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false, search: "" }),
    PickedComboboxOption: ($, { value }) => $.evolve({ selectedItem: value, opened: false, search: "" }),
    UpdatedSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) => {
    const filtered = groceries.filter((item) => item.toLowerCase().includes(model.search.toLowerCase().trim()))

    return h.div.children(
      Box(h, { mb: "xs" }).children(
        Text(h, { span: true, size: "sm", c: "dimmed" }).children("Selected item: "),
        Text(h, { span: true, size: "sm" }).children(model.selectedItem || "Nothing selected")
      ),
      Combobox(h, {
        opened: model.opened,
        onDropdownOpen: Msg.RequestedOpenCombobox(),
        onDropdownClose: Msg.RequestedCloseCombobox(),
        onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
        items: filtered.map((item) => ({ value: item, label: item })),
        // The search input's text
        search: model.search,
        onSearchChange: (search) => Msg.UpdatedSearch({ search }),
        width: 250,
        position: "bottom-start",
        withArrow: true,
        // The button is the target and ComboboxSearch the input
        targetType: "button",
        view: (combobox) => {
          const options = filtered.map((item) => ComboboxOption(combobox, { value: item }).children(item))

          return [
            Button(h, { component: ComboboxTarget(combobox, h.button, { withAriaAttributes: false }) })
              .children("Pick item"),
            ComboboxDropdown(combobox).children(
              ComboboxSearch(combobox, { placeholder: "Search groceries" }),
              ComboboxOptions(combobox).children(
                options.length > 0 ? options : ComboboxEmpty(combobox).children("Nothing found")
              )
            )
          ]
        }
      })
    )
  }
})

export const meta = { centered: true, maxWidth: 340 }
