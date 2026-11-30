import type { Html } from "@effect/ui/html"
import { MaskInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  MaskInput(h, { label: "Phone number", placeholder: "(___) ___-____", mask: "(999) 999-9999", error: "Invalid phone number" })

export const meta = { centered: true, maxWidth: 340 }
