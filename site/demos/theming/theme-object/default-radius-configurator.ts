import { Button, TextInput } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

// The docs page can't change its own --mantine-radius-default, so the preview
// passes the radius to each component; the code shows the theme.
export const configurator: ConfiguratorDemo = {
  render: (h, props) => [
    Button(h, { radius: props.defaultRadius, fullWidth: true }).children("Button with defaultRadius"),
    TextInput(h, {
      mt: "sm",
      radius: props.defaultRadius,
      label: "TextInput with defaultRadius",
      placeholder: "TextInput with default radius"
    })
  ],
  code: (props) => `
import { createMantine, MantineStyles } from "mantine-effect"

const mantine = createMantine({ defaultRadius: "${props.defaultRadius}" })
const { Button, TextInput } = mantine

// Once, near the root: MantineStyles(h, mantine.css)
const view = (h) => [
  Button(h, { fullWidth: true }).children("Button with defaultRadius"),
  TextInput(h, { mt: "sm", label: "TextInput with defaultRadius", placeholder: "TextInput with default radius" })
]
`,
  controls: [{ type: "size", prop: "defaultRadius", initialValue: "sm", libraryValue: null }]
}
