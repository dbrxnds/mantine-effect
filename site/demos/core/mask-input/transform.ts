import type { Html } from "@effect/ui/html"
import { MaskInput, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    MaskInput(h, {
      label: "Promo code",
      placeholder: "AAA-9999",
      mask: "AAA-9999",
      transform: (char) => char.toUpperCase(),
      slotChar: "XXX-0000"
    }),
    Text(h, { size: "sm", mt: "sm", c: "dimmed" }).children("Type lowercase letters – they will be auto-uppercased")
  )

export const meta = { centered: true, maxWidth: 340 }
