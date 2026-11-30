import type { Html } from "@effect/ui/html"
import { Button, CopyButton } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  CopyButton(h, {
    props: { value: "https://mantine.dev" },
    view: (copyButton) =>
      Button(h, { color: copyButton.copied ? "teal" : "blue", component: copyButton.copy(h.button) }).children(
        copyButton.copied ? "Copied url" : "Copy url"
      )
  })

export const meta = { centered: true }
