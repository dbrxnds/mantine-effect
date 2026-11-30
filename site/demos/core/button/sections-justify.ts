import { Button } from "mantine-effect"
import { ImageIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const icon = ImageIcon(h, { size: 14 })
    return [
      Button(h, { fullWidth: true, leftSection: icon, rightSection: icon, variant: "default", ...props }).children(
        "Button label"
      ),
      Button(h, { fullWidth: true, leftSection: icon, variant: "default", mt: "md", ...props }).children("Button label"),
      Button(h, { fullWidth: true, rightSection: icon, variant: "default", mt: "md", ...props }).children(
        "Button label"
      ),
      Button(h, {
        fullWidth: true,
        rightSection: icon,
        leftSection: h.span,
        variant: "default",
        mt: "md",
        ...props
      }).children("Button label")
    ]
  },
  code: (props) => `
import { Button } from "mantine-effect"
import { ImageIcon } from "#icons"

const view = (h) => {
  const icon = ImageIcon(h, { size: 14 })
  return [
    Button(h, { justify: "${props.justify}", fullWidth: true, leftSection: icon, rightSection: icon, variant: "default" })
      .children("Button label"),

    Button(h, { justify: "${props.justify}", fullWidth: true, leftSection: icon, variant: "default", mt: "md" })
      .children("Button label"),

    Button(h, { justify: "${props.justify}", fullWidth: true, rightSection: icon, variant: "default", mt: "md" })
      .children("Button label"),

    Button(h, {
      justify: "${props.justify}",
      fullWidth: true,
      rightSection: icon,
      leftSection: h.span,
      variant: "default",
      mt: "md"
    }).children("Button label")
  ]
}
`,
  controls: [
    { type: "segmented", prop: "justify", data: ["center", "space-between"], initialValue: "center", libraryValue: null }
  ]
}
