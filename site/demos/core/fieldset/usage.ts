import { Fieldset, TextInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Fieldset(h, { legend: "Personal information", ...props }).children(
      TextInput(h, { label: "Your name", placeholder: "Your name" }),
      TextInput(h, { label: "Email", placeholder: "Email", mt: "md" })
    ),
  code: `
import { Fieldset, TextInput } from "mantine-effect"

const view = (h) =>
  Fieldset(h, { legend: "Personal information"{{, props}} }).children(
    TextInput(h, { label: "Your name", placeholder: "Your name" }),
    TextInput(h, { label: "Email", placeholder: "Email", mt: "md" })
  )
`,
  controls: [
    { type: "segmented", prop: "variant", initialValue: "default", libraryValue: "default", data: ["default", "filled", "unstyled"] },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" }
  ]
}

export const meta = { centered: true, maxWidth: 500 }
