import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Code, PhoneInput, type PhoneCountry } from "mantine-effect"

const Flag = (h: Html.H<never>, country: PhoneCountry | null) =>
  h.img
    .attrs({
      src: `https://hatscripts.github.io/circle-flags/flags/${country?.iso2 ?? "xx"}.svg`,
      alt: country?.name ?? "Select country"
    })
    .style({ width: "20px", height: "20px", borderRadius: "20px" })

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String, formattedValue: Schema.String, country: Schema.NullOr(Schema.String) },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputControlledDemo",
  model: Schema.Struct({
    value: Schema.String,
    formattedValue: Schema.String,
    country: Schema.NullOr(Schema.String),
    countriesOpened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: "+1", formattedValue: "", country: null, countriesOpened: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPhone: ({ value, formattedValue, country }) => $.evolve({ value, formattedValue, country }),
      RequestedOpenCountries: () => $.evolve({ countriesOpened: true }),
      RequestedCloseCountries: () => $.evolve({ countriesOpened: false })
    }),
  view: (h, model) =>
    h.div.children(
      PhoneInput(h, {
        label: "Phone number",
        placeholder: "Your phone number",
        defaultCountry: "us",
        value: model.value,
        onChange: (rawValue, details) =>
          Msg.UpdatedPhone({
            value: rawValue,
            formattedValue: details.formattedValue,
            country: details.country?.iso2 ?? null
          }),
        dropdownOpened: model.countriesOpened,
        onDropdownOpen: Msg.RequestedOpenCountries(),
        onDropdownClose: Msg.RequestedCloseCountries(),
        renderFlag: Flag
      }),
      Code(h, { block: true, mt: "md" }).children(
        [
          `Raw value: ${model.value}`,
          `Formatted: ${model.formattedValue}`,
          `Country: ${model.country ?? "–"}`
        ].join("\n")
      )
    )
})

export const meta = { centered: true, maxWidth: 340 }
