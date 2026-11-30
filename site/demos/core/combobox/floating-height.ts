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

const countries = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Argentina", "Armenia", "Australia", "Austria",
  "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin",
  "Bhutan", "Bolivia", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cambodia",
  "Cameroon", "Canada", "Cape Verde", "Chad", "Chile", "China", "Colombia", "Comoros", "Costa Rica",
  "Croatia", "Cuba", "Cyprus", "Czech Republic", "Denmark", "Djibouti", "Dominica", "Ecuador", "Egypt",
  "El Salvador", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France", "Gabon", "Gambia",
  "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guyana", "Haiti", "Honduras",
  "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Jamaica",
  "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon",
  "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Madagascar", "Malawi",
  "Malaysia", "Maldives", "Mali", "Malta", "Mauritania", "Mauritius", "Mexico", "Moldova", "Monaco",
  "Mongolia"
]

const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxFloatingHeightDemo",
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
      items: countries.map((item) => ({ value: item, label: item })),
      value: model.value,
      // A press on a button target toggles the dropdown
      targetType: "button",
      floatingHeight: "viewport",
      view: (combobox) => {
        const options = countries.map((item) => ComboboxOption(combobox, { value: item }).children(item))

        return [
          InputBase(h, {
            component: ComboboxTarget(combobox, h.button),
            type: "button",
            pointer: true,
            rightSection: ComboboxChevron(h),
            rightSectionPointerEvents: "none",
            children: model.value || InputPlaceholder(h).children("Pick a country")
          }),
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              ScrollAreaAutosize(h, {
                mah: "var(--combobox-floating-options-max-height)",
                type: "scroll",
                children: options
              })
            )
          )
        ]
      }
    })
})

export const meta = { centered: true, maxWidth: 340 }
