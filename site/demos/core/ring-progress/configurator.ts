import { RingProgress } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    RingProgress(h, {
      ...props,
      sections: [
        { value: 40, color: "cyan" },
        { value: 15, color: "orange" },
        { value: 15, color: "grape" }
      ]
    }),
  code: `
import { RingProgress } from "mantine-effect"

const view = (h) =>
  RingProgress(h, {
    sections: [
      { value: 40, color: "cyan" },
      { value: 15, color: "orange" },
      { value: 15, color: "grape" }
    ]{{, props}}
  })
`,
  controls: [
    { prop: "size", type: "number", initialValue: 120, step: 10, min: 60, max: 400, libraryValue: null },
    { prop: "thickness", type: "number", initialValue: 12, step: 1, min: 1, max: 40, libraryValue: null },
    { prop: "roundCaps", type: "boolean", initialValue: true, libraryValue: false }
  ]
}

export const meta = { centered: true }
