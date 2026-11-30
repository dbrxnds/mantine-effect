import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PhoneInput } from "mantine-effect"

const getEmojiFlag = (iso2: string) =>
  iso2
    .toUpperCase()
    .split("")
    .map((char) => String.fromCodePoint(0x1f1e6 + char.charCodeAt(0) - 65))
    .join("")

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputEmojiFlagDemo",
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
        renderFlag: (h, country) =>
          h.span.style({ fontSize: "20px", lineHeight: "1" }).children(country ? getEmojiFlag(country.iso2) : "🌐"),
        value: model.value,
        onChange: (value) => Msg.UpdatedPhone({ value }),
        dropdownOpened: model.countriesOpened,
        onDropdownOpen: Msg.RequestedOpenCountries(),
        onDropdownClose: Msg.RequestedCloseCountries()
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
