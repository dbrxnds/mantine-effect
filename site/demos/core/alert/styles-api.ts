import { Alert } from "mantine-effect"
import { HeartIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Alert",
  render: (h, props) =>
    Alert(h, { title: "Alert title", icon: HeartIcon(h), withCloseButton: true, ...props }).children(
      "Lorem ipsum dolor sit, amet consectetur adipisicing elit. Sunt corporis natus veniam quis cupiditate enim architecto mollitia numquam temporibus, consectetur nam laboriosam voluptates nemo facilis? Exercitationem aut praesentium quibusdam reiciendis."
    ),
  code: `
import { Alert } from "mantine-effect"
import { HeartIcon } from "#icons"

const view = (h) => {
  const icon = HeartIcon(h)
  return Alert(h, { title: "Alert title", icon, withCloseButton: true{{, props}} }).children(
    "Lorem ipsum dolor sit, amet consectetur adipisicing elit. Sunt corporis natus veniam quis cupiditate enim architecto mollitia numquam temporibus, consectetur nam laboriosam voluptates nemo facilis? Exercitationem aut praesentium quibusdam reiciendis."
  )
}
`
}

export const meta = { centered: true, maxWidth: 440 }
