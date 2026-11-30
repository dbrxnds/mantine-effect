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

const Field = Schema.Literals(["boolean", "message"])

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { field: Field, value: Schema.String },
  RequestedOpenCountries: { field: Field },
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputErrorDemo",
  model: Schema.Struct({
    values: Schema.Struct({ boolean: Schema.String, message: Schema.String }),
    countriesOpened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { boolean: "", message: "" }, countriesOpened: null }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPhone: ({ field, value }) => $.evolve({ values: (values) => ({ ...values, [field]: value }) }),
      RequestedOpenCountries: ({ field }) => $.evolve({ countriesOpened: field }),
      RequestedCloseCountries: () => $.evolve({ countriesOpened: null })
    }),
  view: (h, model) =>
    h.div.children(
      PhoneInput(h, {
        label: "Boolean error",
        placeholder: "Your phone number",
        defaultCountry: "us",
        error: true,
        renderFlag: Flag,
        value: model.values.boolean,
        onChange: (value) => Msg.UpdatedPhone({ field: "boolean", value }),
        dropdownOpened: model.countriesOpened === "boolean",
        onDropdownOpen: Msg.RequestedOpenCountries({ field: "boolean" }),
        onDropdownClose: Msg.RequestedCloseCountries()
      }),
      PhoneInput(h, {
        mt: "md",
        label: "With error message",
        placeholder: "Your phone number",
        defaultCountry: "us",
        error: "Invalid phone number",
        renderFlag: Flag,
        value: model.values.message,
        onChange: (value) => Msg.UpdatedPhone({ field: "message", value }),
        dropdownOpened: model.countriesOpened === "message",
        onDropdownOpen: Msg.RequestedOpenCountries({ field: "message" }),
        onDropdownClose: Msg.RequestedCloseCountries()
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
