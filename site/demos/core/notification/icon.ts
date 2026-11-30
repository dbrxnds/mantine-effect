import type { Html } from "@effect/ui/html"
import { Notification } from "mantine-effect"
import { CheckIcon, XIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  const xIcon = XIcon(h, { size: 20 })
  const checkIcon = CheckIcon(h, { size: 20 })

  return h.div.children(
    Notification(h, { icon: xIcon, color: "red", title: "Bummer!" }).children("Something went wrong"),
    Notification(h, { icon: checkIcon, color: "teal", title: "All good!", mt: "md" }).children("Everything is fine")
  )
}

export const meta = { dimmed: true, maxWidth: 400, centered: true }
