import { Mention, Mentions } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

const users = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" }
]

export const stylesApi: StylesApiDemo = {
  component: "Mentions",
  render: (h, props) =>
    Mentions(h, {
      ...props,
      label: "Mentions",
      description: "Description",
      value: "Ping @[Walter White](walter)",
      placeholder: "Type @ to mention someone",
      minRows: 3,
      sources: [Mention({ trigger: "@", data: users })]
    }),
  code: `
import { Mention, Mentions } from "mantine-effect"

const users = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" }
]

const view = (h) =>
  Mentions(h, {
    label: "Mentions",
    description: "Description",
    value: "Ping @[Walter White](walter)",
    placeholder: "Type @ to mention someone",
    minRows: 3{{, props}},
    sources: [Mention({ trigger: "@", data: users })]
  })
`
}

export const meta = { centered: true, maxWidth: 400 }
