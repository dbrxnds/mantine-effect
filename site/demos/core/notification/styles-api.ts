import { Box, Notification } from "mantine-effect"
import { CheckIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Notification",
  render: (h, props) =>
    Box(h, { maw: 400, mx: "auto" }).children(
      Notification(h, { title: "Please wait", loading: true, withCloseButton: false, ...props }).children(
        "The application is trying to reconnect to the server"
      ),
      Notification(h, { mt: "md", icon: CheckIcon(h, { size: 18 }), title: "We notify you that", ...props }).children(
        "You are now obligated to give a star to Mantine project on GitHub"
      )
    ),
  code: `
import { Notification } from "mantine-effect"

const view = (h) =>
  Notification(h, { title: "We notify you that"{{, props}} }).children(
    "You are now obligated to give a star to Mantine project on GitHub"
  )
`
}

export const meta = { centered: true, dimmed: true }
