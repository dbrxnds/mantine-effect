import type { Html } from "@effect/ui/html"
import { Stepper } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stepper(h, {
    active: 1,
    steps: [
      { label: "Step 1", description: "Create an account" },
      { label: "Step 2", description: "Verify email", loading: true },
      { label: "Step 3", description: "Get full access" }
    ]
  })
