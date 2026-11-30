import { NativeSelect } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "NativeSelect",
  render: (h, props) =>
    NativeSelect(h, {
      ...props,
      data: ["React", "Angular"],
      label: "NativeSelect label",
      description: "NativeSelect description",
      error: "NativeSelect error",
      withAsterisk: true
    }),
  code: `
import { NativeSelect } from "mantine-effect"

const view = (h) =>
  NativeSelect(h, {
    data: ["React", "Angular"],
    label: "NativeSelect label",
    description: "NativeSelect description",
    error: "NativeSelect error",
    withAsterisk: true{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
