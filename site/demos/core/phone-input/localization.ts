import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PhoneInput } from "mantine-effect"

const COUNTRIES_ES: Record<string, string> = {
  us: "Estados Unidos",
  gb: "Reino Unido",
  es: "España",
  mx: "México",
  ar: "Argentina"
}

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputLocalizationDemo",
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
        label: "Número de teléfono",
        placeholder: "Tu número de teléfono",
        defaultCountry: "es",
        onlyCountries: ["us", "gb", "es", "mx", "ar"],
        nothingFoundMessage: "No se encontraron países",
        searchPlaceholder: "Buscar países",
        selectCountryLabel: "Seleccionar país",
        getCountryLabel: (country) => COUNTRIES_ES[country.iso2] ?? country.name,
        renderFlag: (h, country) =>
          h.img
            .attrs({
              src: `https://hatscripts.github.io/circle-flags/flags/${country?.iso2 ?? "xx"}.svg`,
              alt: country ? COUNTRIES_ES[country.iso2] ?? country.name : "Seleccionar país"
            })
            .style({ width: "20px", height: "20px", borderRadius: "20px" }),
        renderCountryOption: (h, country) =>
          h.span.style({ display: "flex", alignItems: "center", gap: "8px", width: "100%" }).children(
            h.img
              .attrs({
                src: `https://hatscripts.github.io/circle-flags/flags/${country.iso2}.svg`,
                alt: COUNTRIES_ES[country.iso2] ?? country.name
              })
              .style({ width: "20px", height: "20px", borderRadius: "20px" }),
            h.span.style({ flex: "1" }).children(COUNTRIES_ES[country.iso2] ?? country.name),
            h.span.style({ opacity: "0.5", fontSize: "var(--mantine-font-size-xs)" }).children(`+${country.dialCode}`)
          ),
        value: model.value,
        onChange: (value) => Msg.UpdatedPhone({ value }),
        dropdownOpened: model.countriesOpened,
        onDropdownOpen: Msg.RequestedOpenCountries(),
        onDropdownClose: Msg.RequestedCloseCountries()
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
