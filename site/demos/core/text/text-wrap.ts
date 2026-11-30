import { Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Text(h, props).children(
      "Lorem, ipsum dolor sit amet consectetur adipisicing elit. Quasi voluptatibus inventore iusto cum dolore molestiae perspiciatis! Totam repudiandae impedit maxime!"
    ),
  code: `
import { Text } from "mantine-effect"

const view = (h) =>
  Text(h, {{props}}).children(
    "Lorem, ipsum dolor sit amet consectetur adipisicing elit. Quasi voluptatibus inventore iusto cum dolore molestiae perspiciatis! Totam repudiandae impedit maxime!"
  )
`,
  controls: [
    {
      type: "segmented",
      prop: "textWrap",
      initialValue: "wrap",
      libraryValue: null,
      data: [
        { value: "wrap", label: "wrap" },
        { value: "balance", label: "balance" }
      ]
    }
  ]
}

export const meta = { centered: true }
