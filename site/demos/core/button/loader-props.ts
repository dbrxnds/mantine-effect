import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Button(h, { loading: true, loaderProps: { type: "dots" } }).children("Loading button")

export const meta = { centered: true }
