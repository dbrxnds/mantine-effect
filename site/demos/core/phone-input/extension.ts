import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Code, PhoneInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "PhoneInputExtensionDemo",
  model: Schema.Struct({ value: Schema.String, countriesOpened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "+12025551234x1234", countriesOpened: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPhone: ({ value }) => $.evolve({ value }),
      RequestedOpenCountries: () => $.evolve({ countriesOpened: true }),
      RequestedCloseCountries: () => $.evolve({ countriesOpened: false })
    }),
  view: (h, model) =>
    h.div.children(
      PhoneInput(h, {
        label: "Office phone",
        description: "Enter an extension after x",
        withExtension: true,
        value: model.value,
        onChange: (value) => Msg.UpdatedPhone({ value }),
        dropdownOpened: model.countriesOpened,
        onDropdownOpen: Msg.RequestedOpenCountries(),
        onDropdownClose: Msg.RequestedCloseCountries()
      }),
      Code(h, { block: true, mt: "md" }).children(model.value)
    )
})

export const meta = { centered: true, maxWidth: 340 }
