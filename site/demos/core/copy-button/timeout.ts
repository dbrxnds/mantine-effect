import type { Html } from "@effect/ui/html"
import { ActionIcon, CopyButton, Tooltip } from "mantine-effect"
import { CheckIcon, CopyIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  CopyButton(h, {
    props: { value: "https://mantine.dev", timeout: 2000 },
    view: (copyButton) =>
      Tooltip(h, {
        label: copyButton.copied ? "Copied" : "Copy",
        withArrow: true,
        position: "right",
        children: ActionIcon(h, {
          color: copyButton.copied ? "teal" : "gray",
          variant: "subtle",
          component: copyButton.copy(h.button)
        }).children(copyButton.copied ? CheckIcon(h, { size: 16 }) : CopyIcon(h, { size: 16 }))
      })
  })

export const meta = { centered: true }
