import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Combobox,
  ComboboxChevron,
  ComboboxDropdown,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  InputBase,
  InputPlaceholder,
  ScrollAreaAutosize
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
  PickedComboboxOption: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxScrollAreaDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    PickedComboboxOption: ($, { value }) => $.evolve({ value, opened: false })
  },
  view: (h, model) =>
    Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      items: groceries.map((item) => ({ value: item, label: item })),
      value: model.value,
      // A press on a button target toggles the dropdown
      targetType: "button",
      view: (combobox) => {
        const options = groceries.map((item) => ComboboxOption(combobox, { value: item }).children(item))

        return [
          InputBase(h, {
            component: ComboboxTarget(combobox, h.button),
            type: "button",
            pointer: true,
            rightSection: ComboboxChevron(h),
            rightSectionPointerEvents: "none",
            children: model.value || InputPlaceholder(h).children("Pick value")
          }),
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              ScrollAreaAutosize(h, { type: "scroll", mah: 200, children: options })
            )
          )
        ]
      }
    })
})

export const meta = { centered: true, maxWidth: 340 }
