import { Blockquote } from "mantine-effect"
import { InfoIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const icon = InfoIcon(h)
    return Blockquote(h, { icon, cite: "– Forrest Gump", ...props }).children(
      "Life is like a box of chocolates. You never know what you are gonna get. But whatever you get, you should make the most of it and enjoy every moment."
    )
  },
  code: `
import { Blockquote } from "mantine-effect"
import { InfoIcon } from "#icons"

const view = (h) => {
  const icon = InfoIcon(h)
  return Blockquote(h, { icon, cite: "– Forrest Gump"{{, props}} }).children(
    "Life is like a box of chocolates. You never know what you are gonna get. But whatever you get, you should make the most of it and enjoy every moment."
  )
}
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
