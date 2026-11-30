import { Pagination } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Pagination",
  render: (h, props) => Pagination(h, { total: 10, ...props }),
  code: `
import { Pagination } from "mantine-effect"

const view = (h) => Pagination(h, { total: 10{{, props}} })
`
}

export const meta = { centered: true }
