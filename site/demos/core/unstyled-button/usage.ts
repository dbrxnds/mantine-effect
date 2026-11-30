import type { Html } from "@effect/ui/html"
import { UnstyledButton } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => UnstyledButton(h).children("Button without styles")

export const meta = { centered: true }
