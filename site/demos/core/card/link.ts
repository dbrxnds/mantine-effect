import type { Html } from "@effect/ui/html"
import { Card, CardSection, Image, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Card(h, { shadow: "sm", padding: "lg", component: "a" })
    .attr("href", "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    .attr("target", "_blank")
    .children(
      CardSection(h).children(
        Image(h, {
          src:
            "https://images.unsplash.com/photo-1579227114347-15d08fc37cae?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=2550&q=80",
          h: 160,
          alt: "No way!"
        })
      ),
      Text(h, { fw: 500, size: "lg", mt: "md" }).children("You've won a million dollars in cash!"),
      Text(h, { mt: "xs", c: "dimmed", size: "sm" }).children(
        "Please click anywhere on this card to claim your reward, this is not a fraud, trust us"
      )
    )

export const meta = { centered: true, maxWidth: 340, dimmed: true }
