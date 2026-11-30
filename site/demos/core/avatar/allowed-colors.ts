import type { Html } from "@effect/ui/html"
import { Avatar, Group } from "mantine-effect"

const names = ["John Doe", "Jane Mol", "Alex Lump", "Sarah Condor", "Mike Johnson", "Kate Kok", "Tom Smith"]

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    names.map((name) => Avatar(h, { name, color: "initials", allowedInitialsColors: ["blue", "red"] }))
  )

export const meta = { centered: true }
