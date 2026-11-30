import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PhoneInput, type PhoneCountry } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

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

const PhoneInputConfigurator = Html.component({
  name: "PhoneInputConfiguratorDemo",
  props: Schema.Struct({
    variant: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    label: Schema.String,
    withAsterisk: Schema.Boolean,
    description: Schema.String,
    error: Schema.String
  }),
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
        ...h.props,
        id: "phone-input-configurator",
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
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    PhoneInputConfigurator(h, {
      props: {
        variant: String(props.variant),
        size: String(props.size),
        radius: String(props.radius),
        label: String(props.label ?? ""),
        withAsterisk: props.withAsterisk === true,
        description: String(props.description ?? ""),
        error: String(props.error ?? "")
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PhoneInput } from "mantine-effect"

const Flag = (h, country) =>
  h.img
    .attrs({
      src: \`https://hatscripts.github.io/circle-flags/flags/\${country?.iso2 ?? "xx"}.svg\`,
      alt: country?.name ?? "Select country"
    })
    .style({ width: "20px", height: "20px", borderRadius: "20px" })

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})

export const Demo = Html.component({
  name: "Demo",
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
  view: (h, model) =>
    h.div.children(
      PhoneInput(h, {
        placeholder: "Your phone number",
        defaultCountry: "us",
        renderFlag: Flag,
        value: model.value,
        onChange: (value) => Msg.UpdatedPhone({ value }),
        dropdownOpened: model.countriesOpened,
        onDropdownOpen: Msg.RequestedOpenCountries(),
        onDropdownClose: Msg.RequestedCloseCountries(){{, props}}
      })
    )
})
`,
  controls: [
    { type: "segmented", prop: "variant", data: ["default", "filled", "unstyled"], initialValue: "default", libraryValue: "default" },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: "" },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: "" },
    { type: "string", prop: "error", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
