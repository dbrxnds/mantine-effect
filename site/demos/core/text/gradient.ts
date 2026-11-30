import { Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Text(h, {
      size: "xl",
      fw: 900,
      variant: "gradient",
      gradient: { from: props.gradientFrom, to: props.gradientTo, deg: props.gradientDegree }
    }).children("Gradient Text"),
  code: (props) => `
import { Text } from "mantine-effect"

const view = (h) =>
  Text(h, {
    size: "xl",
    fw: 900,
    variant: "gradient",
    gradient: { from: "${props.gradientFrom}", to: "${props.gradientTo}", deg: ${props.gradientDegree} }
  }).children("Gradient Text")
`,
  controls: [
    { prop: "gradientFrom", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "gradientTo", type: "color", initialValue: "cyan", libraryValue: null },
    { prop: "gradientDegree", type: "number", initialValue: 90, libraryValue: null, min: 0, max: 360, step: 15 }
  ]
}

export const meta = { centered: true }
