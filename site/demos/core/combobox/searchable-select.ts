import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Combobox,
  ComboboxChevron,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  renderInputBase
} from "mantine-effect"

const groceries = ["🍎 Apples", "🍌 Bananas", "🥦 Broccoli", "🥕 Carrots", "🍫 Chocolate"]

const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String },
  UpdatedSearch: { search: Schema.String },
  BlurredSearch: {}
})

export const Demo = Html.component({
  name: "ComboboxSearchableSelectDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String), search: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null, search: "" }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    PickedComboboxOption: ($, { value }) => $.evolve({ value, search: value, opened: false }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    BlurredSearch: ($) => $.evolve({ opened: false, search: $.model.value || "" })
  },
  view: (h, model) => {
    const shouldFilterOptions = groceries.every((item) => item !== model.search)
    const filteredOptions = shouldFilterOptions
      ? groceries.filter((item) => item.toLowerCase().includes(model.search.toLowerCase().trim()))
      : groceries

    return Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      // The filtered options: the highlight follows them
      items: filteredOptions.map((item) => ({ value: item, label: item })),
      value: model.value,
      search: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      openOnInputClick: true,
      view: (combobox) => {
        const options = filteredOptions.map((item) => ComboboxOption(combobox, { value: item }).children(item))
        const target = ComboboxTarget(combobox, h.input)
          .on("focus", Msg.RequestedOpenCombobox())
          .on("blur", Msg.BlurredSearch())

        return [
          renderInputBase(h, target, {
            theme: combobox.theme,
            rightSection: ComboboxChevron(h),
            rightSectionPointerEvents: "none"
          }, { staticSelector: "InputBase", fieldAttrs: { placeholder: "Search value" } }).root,
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              options.length > 0 ? options : ComboboxEmpty(combobox).children("Nothing found")
            )
          )
        ]
      }
    })
  }
})

export const meta = { centered: true, maxWidth: 340 }
