import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PhoneInput, type PhoneCountry } from "mantine-effect"

const Flag = (h: Html.H<never>, country: PhoneCountry | null) =>
  h.img
    .attrs({
      src: `https://hatscripts.github.io/circle-flags/flags/${country?.iso2 ?? "xx"}.svg`,
      alt: country?.name ?? "Select country"
    })
    .style({ width: "20px", height: "20px", borderRadius: "20px" })

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputDropdownPositionDemo",
  model: Schema.Struct({ value: Schema.String, countriesOpened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "", countriesOpened: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPhone: ({ value }) => $.evolve({ value }),
      RequestedOpenCountries: () => $.evolve({ countriesOpened: true }),
      RequestedCloseCountries: () => $.evolve({ countriesOpened: false })
    }),
  // PhoneInput returns a view node, not an element builder: a component's view wraps it.
  view: (h, model) =>
    h.div.children(
      PhoneInput(h, {
        label: "Phone number",
        placeholder: "Your phone number",
        defaultCountry: "us",
        comboboxProps: { position: "top", middlewares: { flip: false, shift: false } },
        renderFlag: Flag,
        value: model.value,
        onChange: (value) => Msg.UpdatedPhone({ value }),
        dropdownOpened: model.countriesOpened,
        onDropdownOpen: Msg.RequestedOpenCountries(),
        onDropdownClose: Msg.RequestedCloseCountries()
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
