import type { Html } from "@effect/ui/html"
import { Textarea } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    Textarea(h, {
      placeholder: "Autosize with no rows limit",
      label: "Autosize with no rows limit",
      autosize: true,
      minRows: 4
    }),
    Textarea(h, {
      label: "Autosize with 4 rows max",
      placeholder: "Autosize with 4 rows max",
      autosize: true,
      minRows: 2,
      maxRows: 4
    })
  )

export const meta = { centered: true, maxWidth: 340 }
