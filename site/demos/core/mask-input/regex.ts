import type { Html } from "@effect/ui/html"
import { MaskInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  MaskInput(h, { label: "Time (HH:MM)", placeholder: "__:__", mask: [/[0-2]/, /\d/, ":", /[0-5]/, /\d/] })

export const meta = { centered: true, maxWidth: 340 }
