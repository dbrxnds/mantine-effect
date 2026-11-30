import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, PhoneInput, type PhoneCountry, Popover, PopoverDropdown, PopoverTarget } from "mantine-effect"

const Flag = (h: Html.H<never>, country: PhoneCountry | null) =>
  h.img
    .attrs({
      src: `https://hatscripts.github.io/circle-flags/flags/${country?.iso2 ?? "xx"}.svg`,
      alt: country?.name ?? "Select country"
    })
    .style({ width: "20px", height: "20px", borderRadius: "20px" })

const Msg = UiSchema.TaggedEnum({
  RequestedOpenPopover: {},
  RequestedClosePopover: {},
  UpdatedPhone: { value: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputWithinPopoverDemo",
  model: Schema.Struct({ popoverOpened: Schema.Boolean, value: Schema.String, countriesOpened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ popoverOpened: false, value: "", countriesOpened: false }),
  update: ($, message) =>
    Msg.match(message, {
      RequestedOpenPopover: () => $.evolve({ popoverOpened: true }),
      RequestedClosePopover: () => $.evolve({ popoverOpened: false, countriesOpened: false }),
      UpdatedPhone: ({ value }) => $.evolve({ value }),
      RequestedOpenCountries: () => $.evolve({ countriesOpened: true }),
      RequestedCloseCountries: () => $.evolve({ countriesOpened: false })
    }),
  view: (h, model) =>
    Popover(h, {
      opened: model.popoverOpened,
      onChange: (opened) => (opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover()),
      width: 300,
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        PopoverTarget(popover, Button(h).children("Toggle popover")),
        PopoverDropdown(popover).children(
          PhoneInput(h, {
            label: "Phone number",
            placeholder: "Your phone number",
            defaultCountry: "us",
            renderFlag: Flag,
            value: model.value,
            onChange: (value) => Msg.UpdatedPhone({ value }),
            dropdownOpened: model.countriesOpened,
            onDropdownOpen: Msg.RequestedOpenCountries(),
            onDropdownClose: Msg.RequestedCloseCountries()
          })
        )
      ]
    })
})

export const meta = { centered: true }
