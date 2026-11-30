/**
 * Anchor — Mantine `Anchor` on Effect UI: a link styled as `Text`.
 *
 * Upstream: `@mantine/core/components/Anchor`. Same DOM (`Text` rendered as
 * an `<a>`), classes (`mantine-Text-root mantine-Anchor-root`), data
 * attributes and CSS variables. `href`, `target` and `rel` are written on the
 * link. The returned builder is the link: `.children(...)` lands in it.
 *
 *   Anchor(h, { href: "/docs", underline: "always" }).children("Docs")
 *
 * Declared divergences: same as `Text` (no leaked `color` attribute).
 */
import type { Html } from "@effect/ui/html"
import { AnchorClasses } from "../core/classes.ts"
import { cx, useProps } from "../core/styles.ts"
import type { BoxElement } from "./Box.ts"
import { renderText, type TextOptions } from "./Text.ts"

export type AnchorSelector = "root"

export interface AnchorOptions<T extends Html.ContainerTag = "a"> extends TextOptions<T> {
  /** When the underline shows. Defaults to `hover`. */
  readonly underline?: "always" | "hover" | "not-hover" | "never" | undefined
  readonly href?: string | undefined
  readonly target?: string | undefined
  readonly rel?: string | undefined
}

export const Anchor = <Msg, T extends Html.ContainerTag = "a">(
  h: Html.H<Msg>,
  options: AnchorOptions<T> = {}
): BoxElement<Msg, T> => {
  const { underline, className, unstyled, mod, href, target, rel, ...others } = useProps<AnchorOptions<T>>(
    "Anchor",
    { underline: "hover" },
    options
  )
  return renderText(h, {
    component: "a" as T,
    ...others,
    className: cx(!unstyled && AnchorClasses.root, className),
    unstyled,
    mod: [{ underline }, mod]
  }, "Anchor").attrs({ href, target, rel })
}
