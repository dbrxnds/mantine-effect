import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  NativeSelect(h, { label: "Native Select", data: ["React", "Angular", "Vue", "Svelte"], success: "Looks good!" })

export const meta = { centered: true, maxWidth: 340 }
