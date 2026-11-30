import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  CheckIcon,
  Combobox,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxOption,
  ComboboxOptions,
  Group,
  Pill,
  PillGroup,
  PillsInput,
  PillsInputField
} from "mantine-effect"

const groceries = [
  "🍎 Apples", "🍌 Bananas", "🥦 Broccoli", "🥕 Carrots", "🍫 Chocolate", "🍇 Grapes", "🍋 Lemon",
  "🥬 Lettuce", "🍄 Mushrooms", "🍊 Oranges", "🥔 Potatoes", "🍅 Tomatoes", "🥚 Eggs", "🥛 Milk", "🍞 Bread",
  "🍗 Chicken", "🍔 Hamburger", "🧀 Cheese", "🥩 Steak", "🍟 French Fries", "🍕 Pizza", "🥦 Cauliflower",
  "🥜 Peanuts", "🍦 Ice Cream", "🍯 Honey", "🥖 Baguette", "🍣 Sushi", "🥝 Kiwi", "🍓 Strawberries"
]
const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String },
  RemovedValue: { value: Schema.String },
  UpdatedSearch: { search: Schema.String }
})

export const Demo = Html.component({
  name: "PillsInputSearchableMultiselectDemo",
  model: Schema.Struct({ opened: Schema.Boolean, search: Schema.String, value: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, search: "", value: [] }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    PickedComboboxOption: ($, { value }) =>
      $.evolve({
        value: (current) => current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
      }),
    RemovedValue: ($, { value }) => $.evolve({ value: (current) => current.filter((v) => v !== value) }),
    UpdatedSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) => {
    const filtered = groceries.filter((item) => item.toLowerCase().includes(model.search.trim().toLowerCase()))

    return Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      items: filtered.map((item) => ({ value: item, label: item })),
      value: model.value,
      multiple: true,
      search: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      openOnInputClick: true,
      view: (combobox) => {
        const values = model.value.map((item) =>
          Pill(h, { withRemoveButton: true, onRemove: Msg.RemovedValue({ value: item }) }).children(item)
        )
        const options = filtered.map((item) =>
          ComboboxOption(combobox, { value: item, active: model.value.includes(item) }).children(
            Group(h, { gap: "sm" }).children(
              model.value.includes(item) ? CheckIcon(h, { size: 12 }) : null,
              h.span.children(item)
            )
          )
        )

        return [
          // The box is the dropdown target and the field the events target
          PillsInput(h, {
            combobox,
            children: (pillsInput) =>
              PillGroup(h).children(
                values,
                PillsInputField(h, {
                  pillsInput,
                  onFocus: Msg.RequestedOpenCombobox(),
                  value: model.search,
                  placeholder: "Search values",
                  // The field's own keys, before the combobox's
                  part: (field) =>
                    (field as typeof h.input).on("keydown", ({ key }) => {
                      const last = model.value[model.value.length - 1]
                      return key === "Backspace" && model.search.length === 0 && last !== undefined
                        ? Msg.RemovedValue({ value: last })
                        : undefined
                    }) as typeof field
                })
              )
          }),
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              options.length > 0 ? options : ComboboxEmpty(combobox).children("Nothing found...")
            )
          )
        ]
      }
    })
  }
})

export const meta = { centered: true, maxWidth: 340 }
