/**
 * Mantine's `getTransitionStyles` (`components/Transition/get-transition-styles`):
 * the inline styles of an element at one transition status.
 */
import type { Html } from "@effect/ui/html"
import { transitions } from "./transitions.ts"

type CssValues = Readonly<Record<string, string | number>>

/** A custom transition, as Mantine's `MantineTransitionStyles`. */
export interface MantineTransitionStyles {
  readonly common?: CssValues | undefined
  readonly in: CssValues
  readonly out: CssValues
  readonly transitionProperty: string
}

export type MantineTransition = keyof typeof transitions | MantineTransitionStyles

export type TransitionStatus = "entered" | "exited" | "entering" | "exiting" | "pre-entering" | "pre-exiting"

const transitionStatuses: Readonly<Record<TransitionStatus, "in" | "out">> = {
  entering: "in",
  entered: "in",
  exiting: "out",
  exited: "out",
  "pre-exiting": "out",
  "pre-entering": "out"
}

const strings = (values: CssValues | undefined): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(values ?? {})) out[key] = String(value)
  return out
}

export const getTransitionStyles = ({ transition, state, duration, timingFunction }: {
  readonly transition: MantineTransition | (string & {})
  readonly state: TransitionStatus
  readonly duration: number
  readonly timingFunction: string
}): Html.Style => {
  const shared = {
    WebkitBackfaceVisibility: "hidden",
    transitionDuration: `${duration}ms`,
    transitionTimingFunction: timingFunction
  }
  const styles: MantineTransitionStyles | undefined = typeof transition === "string"
    ? (transitions as Readonly<Record<string, MantineTransitionStyles>>)[transition]
    : transition
  if (styles === undefined) return {}
  return {
    transitionProperty: styles.transitionProperty,
    ...shared,
    ...strings(styles.common),
    ...strings(styles[transitionStatuses[state]])
  } as Html.Style
}
