import { PasswordInput } from "mantine-effect"
import { LockIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "PasswordInput",
  render: (h, props) =>
    PasswordInput(h, {
      label: "Label",
      placeholder: "PasswordInput",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      leftSection: LockIcon(h, { size: 18 }),
      ...props
    }),
  code: `
import { PasswordInput } from "mantine-effect"
import { LockIcon } from "#icons"

const view = (h) =>
  PasswordInput(h, {
    label: "Label",
    placeholder: "PasswordInput",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    leftSection: LockIcon(h, { size: 18 }){{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
