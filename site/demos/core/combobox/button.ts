import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Box,
  Button,
  Combobox,
  ComboboxDropdown,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  Text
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
  name: "ComboboxButtonDemo",
  model: Schema.Struct({ opened: Schema.Boolean, selectedItem: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, selectedItem: null }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    PickedComboboxOption: ($, { value }) => $.evolve({ selectedItem: value, opened: false })
  },
  view: (h, model) =>
    h.div.children(
      Box(h, { mb: "xs" }).children(
        Text(h, { span: true, size: "sm", c: "dimmed" }).children("Selected item: "),
        Text(h, { span: true, size: "sm" }).children(model.selectedItem || "Nothing selected")
      ),
      Combobox(h, {
        opened: model.opened,
        onDropdownOpen: Msg.RequestedOpenCombobox(),
        onDropdownClose: Msg.RequestedCloseCombobox(),
        onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
        items: groceries.map((item) => ({ value: item, label: item })),
        width: 250,
        position: "bottom-start",
        withArrow: true,
        // A press on a button target toggles the dropdown
        targetType: "button",
        view: (combobox) => [
          Button(h, { component: ComboboxTarget(combobox, h.button) }).children("Pick item"),
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              groceries.map((item) => ComboboxOption(combobox, { value: item }).children(item))
            )
          )
        ]
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
