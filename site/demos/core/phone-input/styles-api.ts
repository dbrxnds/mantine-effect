import { PhoneInput, type PhoneCountry } from "mantine-effect"
import type { Html } from "@effect/ui/html"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

const Flag = (h: Html.H<never>, country: PhoneCountry | null) =>
  h.img
    .attrs({
      src: `https://hatscripts.github.io/circle-flags/flags/${country?.iso2 ?? "xx"}.svg`,
      alt: country?.name ?? "Select country"
    })
    .style({ width: "20px", height: "20px", borderRadius: "20px" })

export const stylesApi: StylesApiDemo = {
  component: "PhoneInput",
  render: (h, props) =>
    PhoneInput(h, {
      ...props,
      label: "Phone number",
      placeholder: "Your phone number",
      defaultCountry: "us",
      renderFlag: Flag
    }),
  code: `
import { PhoneInput } from "mantine-effect"

const Flag = (h, country) =>
  h.img
    .attrs({
      src: \`https://hatscripts.github.io/circle-flags/flags/\${country?.iso2 ?? "xx"}.svg\`,
      alt: country?.name ?? "Select country"
    })
    .style({ width: "20px", height: "20px", borderRadius: "20px" })

const view = (h) =>
  PhoneInput(h, {
    label: "Phone number",
    placeholder: "Your phone number",
    defaultCountry: "us",
    renderFlag: Flag{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
