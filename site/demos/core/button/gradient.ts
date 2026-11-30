import { Button } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Button(h, {
      variant: "gradient",
      gradient: { from: props.gradientFrom, to: props.gradientTo, deg: props.gradientDegree }
    }).children("Gradient button"),
  code: (props) => `
import { Button } from "mantine-effect"

const view = (h) =>
  Button(h, {
    variant: "gradient",
    gradient: { from: "${props.gradientFrom}", to: "${props.gradientTo}", deg: ${props.gradientDegree} }
  }).children("Gradient button")
`,
  controls: [
    { prop: "gradientFrom", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "gradientTo", type: "color", initialValue: "cyan", libraryValue: null },
    { prop: "gradientDegree", type: "number", initialValue: 90, libraryValue: null, min: 0, max: 360 }
  ]
}

export const meta = { centered: true }
