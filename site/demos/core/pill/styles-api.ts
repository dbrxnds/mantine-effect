import { Box, Pill } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Pill",
  render: (h, props) =>
    Box(h, {
      p: 10,
      display: "flex",
      style: {
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "light-dark(var(--mantine-color-white), var(--mantine-color-dark-5))"
      }
    }).children(Pill(h, { ...props, withRemoveButton: true, style: { flex: "0" } }).children("Test pill")),
  code: `
import { Pill } from "mantine-effect"

const view = (h) => Pill(h, { withRemoveButton: true{{, props}} }).children("Test pill")
`
}

export const meta = { centered: true, maxWidth: 200 }
