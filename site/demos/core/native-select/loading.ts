import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  NativeSelect(h, { label: "Your favorite framework", data: ["React", "Angular", "Vue", "Svelte"], loading: true })

export const meta = { centered: true, maxWidth: 340 }
