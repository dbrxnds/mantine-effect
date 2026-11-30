import { Blockquote } from "mantine-effect"
import { InfoIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const icon = InfoIcon(h)
    return Blockquote(h, { ...props, cite: "– Forrest Gump", icon, mt: "xl" }).children(
      "Life is like an npm install – you never know what you are going to get."
    )
  },
  code: `
import { Blockquote } from "mantine-effect"
import { InfoIcon } from "#icons"

const view = (h) => {
  const icon = InfoIcon(h)
  return Blockquote(h, { cite: "– Forrest Gump", icon, mt: "xl"{{, props}} }).children(
    "Life is like an npm install – you never know what you are going to get."
  )
}
`,
  controls: [
    { type: "color", prop: "color", initialValue: "blue", libraryValue: null },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "number", prop: "iconSize", initialValue: 38, min: 30, max: 60, step: 1, libraryValue: null }
  ]
}

export const meta = { centered: true, maxWidth: 380 }
