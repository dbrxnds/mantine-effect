import type { Html } from "@effect/ui/html"
import {
  createMantine,
  darken,
  defaultVariantColorsResolver,
  parseThemeColor,
  rgba,
  type VariantColorsResolver
} from "mantine-effect"
import { FingerprintIcon, ImageIcon, WarningIcon } from "#icons"

const variantColorResolver: VariantColorsResolver = (input) => {
  const defaultResolvedColors = defaultVariantColorsResolver(input)
  const parsedColor = parseThemeColor({
    color: input.color || input.theme.primaryColor,
    theme: input.theme
  })

  // Override some properties for variant
  if (parsedColor.isThemeColor && parsedColor.color === "lime" && input.variant === "filled") {
    return { ...defaultResolvedColors, color: "var(--mantine-color-black)", hoverColor: "var(--mantine-color-black)" }
  }

  // Completely override variant
  if (input.variant === "light") {
    return {
      background: rgba(parsedColor.value, 0.1),
      hover: rgba(parsedColor.value, 0.15),
      border: `1px solid ${parsedColor.value}`,
      color: darken(parsedColor.value, 0.1)
    }
  }

  // Add new variants support
  if (input.variant === "danger") {
    return {
      background: "var(--mantine-color-red-9)",
      hover: "var(--mantine-color-red-8)",
      color: "var(--mantine-color-white)",
      border: "none"
    }
  }

  return defaultResolvedColors
}

// `createMantine` binds every component to the theme, as MantineThemeProvider's `theme` does.
const { ActionIcon, Group } = createMantine({ variantColorResolver })

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    ActionIcon(h, { color: "lime.4", variant: "filled", size: "lg", "aria-label": "Photo" }).children(
      ImageIcon(h, { size: 20 })
    ),
    ActionIcon(h, { color: "orange", variant: "light", size: "lg", "aria-label": "FingerprintIcon" }).children(
      FingerprintIcon(h, { size: 20 })
    ),
    ActionIcon(h, { variant: "danger", size: "lg", "aria-label": "Error 404" }).children(WarningIcon(h, { size: 20 }))
  )

export const meta = { centered: true, defaultExpanded: false }
