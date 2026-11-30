import type { Html } from "@effect/ui/html"
import { createMantine } from "mantine-effect"

const { Button, Group } = createMantine({
  components: {
    Button: {
      defaultProps: { color: "cyan", variant: "outline" }
    }
  }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Button(h).children("Default button"),
    Button(h, { color: "red", variant: "filled" }).children("Button with props")
  )

export const meta = { centered: true }
