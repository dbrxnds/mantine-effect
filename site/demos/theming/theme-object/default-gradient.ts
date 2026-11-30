import type { Html } from "@effect/ui/html"
import { createMantine } from "mantine-effect"

const { Button } = createMantine({
  defaultGradient: { from: "orange", to: "red", deg: 45 }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  Button(h, { variant: "gradient" }).children("Button with custom default gradient")

export const meta = { centered: true }
