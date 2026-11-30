/**
 * AppShell and its parts — Mantine `AppShell`, `AppShell.Header`,
 * `AppShell.Navbar`, `AppShell.Aside`, `AppShell.Footer`, `AppShell.Main`,
 * `AppShell.Section` and the resize handle of `useAppShellResize` on Effect UI.
 *
 * Upstream: `@mantine/core/components/AppShell` (Mantine 9). Same DOM
 * (`div#id > header, nav, aside, footer, main`, sections with a
 * `resizeHandle` separator when resizable), classes, data attributes and CSS
 * variables. The layout variables (`--app-shell-navbar-width`,
 * `--app-shell-header-offset`, `--app-shell-padding`…) come from Mantine's
 * `AppShellMediaStyles`, ported line by line in `getAppShellVariables`, and
 * are written by `InlineStyles` as the first child of the root (Mantine
 * renders the `<style>` before the root). Their selector is `:root` (Mantine's
 * default `cssVariablesSelector`), or `#<id>` of the root in `static` mode or
 * with `resize`, as in Mantine.
 *
 * Mantine's parts read the shell's settings from React context. Here
 * `children` is a closure that gets them, and each part takes them as
 * `appShell`:
 *
 *   AppShell(h, {
 *     header: { height: 60 },
 *     navbar: { width: 300, breakpoint: "sm", collapsed: { mobile: !model.opened } },
 *     padding: "md",
 *     children: (appShell) => [
 *       AppShellHeader(h, { appShell }).children(Burger(h, …)),
 *       AppShellNavbar(h, { appShell, p: "md" }).children("Navbar"),
 *       AppShellMain(h, { appShell }).children("Main")
 *     ]
 *   })
 *
 * State. The caller owns `collapsed` (and every other layout setting). What
 * Mantine keeps in React state lives in the headless `AppShellBehavior`
 * component's Model: `useResizing`'s `data-resizing` flag (on at first,
 * cleared after `transitionDuration`, set again for 200 ms after each window
 * resize and while the committed sizes settle), and `useAppShellResize`'s
 * drag (active section, pointer start, previewed size, the collapse
 * threshold's last report, the measured section and viewport sizes). The
 * committed sizes are the caller's: `resize.sizes` with
 * `resize.onSizesChange` (Mantine's `initialSizes`, `setSize`, `reset` and
 * `resetAll` become changes to that value); `onResize`, `onResizeEnd` and
 * `onCollapseChange` are Mantine's callbacks. A drag previews its size as the
 * root's inline variables, as Mantine's `applyPreview` does. The handle's
 * keys (arrows, Shift for 50 px steps, Home, End), double click (reset),
 * Escape during a drag (cancel) and `aria-value*` are Mantine's. The
 * direction (`ltr` unless a kit `DirectionProvider` above says `rtl`) flips
 * horizontal deltas, as Mantine's `useDirection`. Two `AppShell`s under one
 * parent need a `key`.
 *
 * With `disabled`, Header, Navbar, Aside and Footer render nothing, as in
 * Mantine: the root drops them from its content when it is built (from its
 * elements at any depth; a section placed inside another component's slot
 * isn't reached).
 *
 * A drag follows the pointer with pointer capture on the handle (Effect UI's
 * `capturePointer`) where Mantine adds document listeners; `body` gets
 * Mantine's `user-select: none` and resize cursor for as long as the drag
 * lasts, through a Subscription that restores the previous values.
 *
 * `cssVariablesSelector` stands in for `MantineProvider`'s setting of that
 * name, which Mantine's media styles read.
 *
 * Declared divergences:
 * - Composition (allowed item 2): the shell's settings reach the parts
 *   through the `appShell` value the `children` closure hands out, not React
 *   context.
 * - State ownership (allowed item 1): `useAppShellResize`'s internal sizes and
 *   `initialSizes` are replaced by the controlled `resize.sizes` +
 *   `resize.onSizesChange`; no `ref`.
 */
import { Command, Mount, Subscription, UiSchema, View } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Duration, Effect, Queue, Schema, Stream } from "effect"
import { AppShellClasses } from "../core/classes.ts"
import { getBreakpointValue, getSortedBreakpoints, InlineStyles, stylesToString } from "../core/responsive.ts"
import type { MantineBreakpoint, MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type GetStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { em, getSpacing, type MantineSpacing, rem } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { boxElement, type BoxElement, mergeStylesApi } from "./Box.ts"

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export type AppShellSelector = "root" | "navbar" | "header" | "main" | "aside" | "footer" | "section" | "resizeHandle"

export type AppShellSize = number | (string & {})
/** A size per breakpoint: `base`, theme keys or any width (`"40em"`, `600`). */
export type AppShellResponsiveSize = Readonly<Record<string, AppShellSize | undefined>>
export type AppShellBreakpoint = MantineBreakpoint | (string & {}) | number

export interface AppShellNavbarConfiguration {
  readonly width?: AppShellSize | AppShellResponsiveSize | undefined
  /** Below this breakpoint the navbar takes the full width and can be collapsed with `collapsed.mobile`. */
  readonly breakpoint?: AppShellBreakpoint | undefined
  readonly collapsed?: { readonly mobile?: boolean | undefined; readonly desktop?: boolean | undefined } | undefined
}
export type AppShellAsideConfiguration = AppShellNavbarConfiguration

export interface AppShellHeaderConfiguration {
  readonly height?: AppShellSize | AppShellResponsiveSize | undefined
  readonly collapsed?: boolean | undefined
  /** Whether the main content is offset by the header's height. Defaults to `true`. */
  readonly offset?: boolean | undefined
}
export type AppShellFooterConfiguration = AppShellHeaderConfiguration

export const AppShellResizeSectionName = Schema.Literals(["navbar", "aside", "header", "footer"])
export type AppShellResizeSection = typeof AppShellResizeSectionName.Type
const RESIZE_SECTION_NAMES: ReadonlyArray<AppShellResizeSection> = ["navbar", "aside", "header", "footer"]

/** Committed sizes per section, in px (Mantine's `AppShellResizeSizes`). */
export const AppShellResizeSizes = Schema.Struct({
  navbar: Schema.optional(Schema.Number),
  aside: Schema.optional(Schema.Number),
  header: Schema.optional(Schema.Number),
  footer: Schema.optional(Schema.Number)
})
export type AppShellResizeSizes = typeof AppShellResizeSizes.Type

export const AppShellResizeSectionOptions = Schema.Struct({
  min: Schema.optional(Schema.Number),
  max: Schema.optional(Schema.Number),
  /** Below this size (px) the drag reports `onCollapseChange(section, true)`. */
  collapseThreshold: Schema.optional(Schema.Number),
  /** The handle's `aria-label`. Defaults to `Resize <section>`. */
  label: Schema.optional(Schema.String)
})
export type AppShellResizeSectionOptions = typeof AppShellResizeSectionOptions.Type

/** Mantine's `useAppShellResize` input, with the sizes controlled by the caller. */
export interface AppShellResizeOptions<Msg> {
  /** Makes the section resizable, with its limits. */
  readonly navbar?: AppShellResizeSectionOptions | undefined
  readonly aside?: AppShellResizeSectionOptions | undefined
  readonly header?: AppShellResizeSectionOptions | undefined
  readonly footer?: AppShellResizeSectionOptions | undefined
  /** Committed sizes. Without one, a section takes its configured width or height. */
  readonly sizes?: AppShellResizeSizes | undefined
  /** The new committed sizes: after a drag or keyboard resize, and without the section on double click (reset). */
  readonly onSizesChange?: ((sizes: AppShellResizeSizes) => NoInfer<Msg> | undefined) | undefined
  /** Each previewed size during a drag. */
  readonly onResize?: ((sizes: AppShellResizeSizes) => NoInfer<Msg> | undefined) | undefined
  /** The sizes once a drag or keyboard resize commits. */
  readonly onResizeEnd?: ((sizes: AppShellResizeSizes) => NoInfer<Msg> | undefined) | undefined
  /** The size crossed the section's `collapseThreshold`. */
  readonly onCollapseChange?: ((section: AppShellResizeSection, collapsed: boolean) => NoInfer<Msg> | undefined) | undefined
}

// ---------------------------------------------------------------------------
// Media styles (AppShellMediaStyles and its helpers)
// ---------------------------------------------------------------------------

type Declarations = Record<string, string>
type MediaStyles = Record<string, Declarations>

const isPrimitiveSize = (size: unknown): boolean => {
  const isBaseSize = typeof size === "object" && size !== null && typeof (size as any).base !== "undefined" &&
    Object.keys(size).length === 1
  return typeof size === "number" || typeof size === "string" || isBaseSize
}

const isResponsiveSize = (size: unknown): size is AppShellResponsiveSize => {
  if (typeof size !== "object" || size === null) return false
  if (Object.keys(size).length === 1 && "base" in size) return false
  return true
}

const getBaseSize = (size: unknown): unknown => typeof size === "object" && size !== null ? (size as any).base : size

const getPaddingValue = (padding: unknown): string | undefined => Number(padding) === 0 ? "0px" : getSpacing(padding)

const getResizedValue = (size: number, axis: "horizontal" | "vertical") =>
  `min(${rem(size)}, ${axis === "horizontal" ? "100vw" : "100dvh"})`

const at = (styles: MediaStyles, key: unknown): Declarations => (styles[String(key)] ??= {})

interface AssignInput {
  readonly baseStyles: Declarations
  readonly minMediaStyles: MediaStyles
  readonly maxMediaStyles: MediaStyles
  readonly theme: MantineTheme
  readonly mode: "fixed" | "static"
  readonly resizedSize: number | undefined
  readonly resizable: boolean | undefined
}

const assignNavbarVariables = (
  { baseStyles, minMediaStyles, maxMediaStyles, theme, mode, resizedSize, resizable }: AssignInput,
  navbar: AppShellNavbarConfiguration | undefined
) => {
  const navbarWidth = navbar?.width
  const collapsedNavbarTransform = "translateX(calc(var(--app-shell-navbar-width) * -1))"
  const collapsedNavbarTransformRtl = "translateX(var(--app-shell-navbar-width))"
  if (navbar?.breakpoint !== undefined && !navbar?.collapsed?.mobile) {
    const media = at(maxMediaStyles, navbar.breakpoint)
    media["--app-shell-navbar-offset"] = "0px"
    media["--app-shell-navbar-width"] = "100%"
    if (mode === "static") media["--app-shell-navbar-grid-width"] = "0px"
    if (resizable) media["--app-shell-navbar-resize-handle-display"] = "none"
  }
  if (resizedSize !== undefined) {
    const resizedValue = getResizedValue(resizedSize, "horizontal")
    baseStyles["--app-shell-navbar-width"] = resizedValue
    baseStyles["--app-shell-navbar-offset"] = resizedValue
    if (mode === "static") baseStyles["--app-shell-navbar-grid-width"] = resizedValue
  } else {
    if (isPrimitiveSize(navbarWidth)) {
      const baseSize = rem(getBaseSize(navbarWidth))
      baseStyles["--app-shell-navbar-width"] = baseSize
      baseStyles["--app-shell-navbar-offset"] = baseSize
      if (mode === "static") baseStyles["--app-shell-navbar-grid-width"] = baseSize
    }
    if (isResponsiveSize(navbarWidth)) {
      if (typeof navbarWidth.base !== "undefined") {
        baseStyles["--app-shell-navbar-width"] = rem(navbarWidth.base)
        baseStyles["--app-shell-navbar-offset"] = rem(navbarWidth.base)
        if (mode === "static") baseStyles["--app-shell-navbar-grid-width"] = rem(navbarWidth.base)
      }
      for (const key of Object.keys(navbarWidth)) {
        if (key === "base") continue
        const media = at(minMediaStyles, key)
        media["--app-shell-navbar-width"] = rem(navbarWidth[key])
        media["--app-shell-navbar-offset"] = rem(navbarWidth[key])
        if (mode === "static") media["--app-shell-navbar-grid-width"] = rem(navbarWidth[key])
      }
    }
  }
  if (navbar?.breakpoint !== undefined && mode === "static") {
    const media = at(minMediaStyles, navbar.breakpoint)
    media["--app-shell-navbar-position"] = "sticky"
    media["--app-shell-navbar-grid-row"] = "2"
    media["--app-shell-navbar-grid-column"] = "1"
    media["--app-shell-main-column-start"] = "2"
  }
  if (navbar?.collapsed?.desktop) {
    const media = at(minMediaStyles, navbar.breakpoint)
    media["--app-shell-navbar-transform"] = collapsedNavbarTransform
    media["--app-shell-navbar-transform-rtl"] = collapsedNavbarTransformRtl
    if (mode === "fixed") media["--app-shell-navbar-offset"] = "0px !important"
    else {
      media["--app-shell-navbar-width"] = "0px"
      media["--app-shell-navbar-display"] = "none"
      media["--app-shell-main-column-start"] = "1"
    }
    if (resizable) media["--app-shell-navbar-resize-handle-display"] = "none"
  }
  if (navbar?.collapsed?.mobile) {
    const media = at(maxMediaStyles, getBreakpointValue(navbar.breakpoint as string, theme.breakpoints) - 0.1)
    media["--app-shell-navbar-width"] = "100%"
    media["--app-shell-navbar-offset"] = "0px"
    if (mode === "static") media["--app-shell-navbar-grid-width"] = "0px"
    media["--app-shell-navbar-transform"] = collapsedNavbarTransform
    media["--app-shell-navbar-transform-rtl"] = collapsedNavbarTransformRtl
    if (resizable) media["--app-shell-navbar-resize-handle-display"] = "none"
  }
}

const assignAsideVariables = (
  { baseStyles, minMediaStyles, maxMediaStyles, theme, mode, resizedSize, resizable }: AssignInput,
  aside: AppShellAsideConfiguration | undefined
) => {
  const asideWidth = aside?.width
  const collapsedAsideTransform = "translateX(var(--app-shell-aside-width))"
  const collapsedAsideTransformRtl = "translateX(calc(var(--app-shell-aside-width) * -1))"
  if (aside?.breakpoint !== undefined && !aside?.collapsed?.mobile) {
    const media = at(maxMediaStyles, aside.breakpoint)
    if (mode === "fixed") {
      media["--app-shell-aside-width"] = "100%"
      media["--app-shell-aside-offset"] = "0px"
    } else {
      media["--app-shell-aside-width"] = "0px"
      media["--app-shell-aside-offset"] = "0px"
    }
    if (resizable) media["--app-shell-aside-resize-handle-display"] = "none"
  }
  if (resizedSize !== undefined) {
    const resizedValue = getResizedValue(resizedSize, "horizontal")
    baseStyles["--app-shell-aside-width"] = resizedValue
    baseStyles["--app-shell-aside-offset"] = resizedValue
    if (mode === "static") baseStyles["--app-shell-aside-grid-width"] = resizedValue
  } else {
    if (isPrimitiveSize(asideWidth)) {
      const baseSize = rem(getBaseSize(asideWidth))
      baseStyles["--app-shell-aside-width"] = baseSize
      baseStyles["--app-shell-aside-offset"] = baseSize
    }
    if (isResponsiveSize(asideWidth)) {
      if (typeof asideWidth.base !== "undefined") {
        baseStyles["--app-shell-aside-width"] = rem(asideWidth.base)
        baseStyles["--app-shell-aside-offset"] = rem(asideWidth.base)
      }
      for (const key of Object.keys(asideWidth)) {
        if (key === "base") continue
        const media = at(minMediaStyles, key)
        media["--app-shell-aside-width"] = rem(asideWidth[key])
        media["--app-shell-aside-offset"] = rem(asideWidth[key])
      }
    }
  }
  if (aside?.breakpoint !== undefined && mode === "static") {
    const media = at(minMediaStyles, aside.breakpoint)
    media["--app-shell-aside-position"] = "sticky"
    media["--app-shell-aside-grid-row"] = "2"
    media["--app-shell-aside-grid-column"] = "3"
    media["--app-shell-main-column-end"] = "3"
  }
  if (aside?.collapsed?.desktop) {
    const media = at(minMediaStyles, aside.breakpoint)
    media["--app-shell-aside-transform"] = collapsedAsideTransform
    media["--app-shell-aside-transform-rtl"] = collapsedAsideTransformRtl
    if (mode === "fixed") media["--app-shell-aside-offset"] = "0px !important"
    else {
      media["--app-shell-aside-width"] = "0px"
      media["--app-shell-aside-display"] = "none"
      media["--app-shell-main-column-end"] = "-1"
    }
    media["--app-shell-aside-scroll-locked-visibility"] = "hidden"
    if (resizable) media["--app-shell-aside-resize-handle-display"] = "none"
  }
  if (aside?.collapsed?.mobile) {
    const media = at(maxMediaStyles, getBreakpointValue(aside.breakpoint as string, theme.breakpoints) - 0.1)
    if (mode === "fixed") {
      media["--app-shell-aside-width"] = "100%"
      media["--app-shell-aside-offset"] = "0px"
    } else media["--app-shell-aside-width"] = "0px"
    media["--app-shell-aside-transform"] = collapsedAsideTransform
    media["--app-shell-aside-transform-rtl"] = collapsedAsideTransformRtl
    media["--app-shell-aside-scroll-locked-visibility"] = "hidden"
    if (resizable) media["--app-shell-aside-resize-handle-display"] = "none"
  }
}

const assignVerticalVariables = (
  section: "header" | "footer",
  { baseStyles, minMediaStyles, mode, resizedSize, resizable }: AssignInput,
  config: AppShellHeaderConfiguration | undefined
) => {
  const prefix = `--app-shell-${section}`
  const height = config?.height
  const collapsedTransform = section === "header"
    ? "translateY(calc(var(--app-shell-header-height) * -1))"
    : "translateY(var(--app-shell-footer-height))"
  const shouldOffset = mode === "static" ? true : config?.offset ?? true
  if (mode === "static" && config) {
    baseStyles[`${prefix}-position`] = "sticky"
    baseStyles[`${prefix}-grid-column`] = "1 / -1"
    baseStyles[`${prefix}-grid-row`] = section === "header" ? "1" : "3"
  }
  if (resizedSize !== undefined) {
    const resizedValue = getResizedValue(resizedSize, "vertical")
    baseStyles[`${prefix}-height`] = resizedValue
    if (shouldOffset) baseStyles[`${prefix}-offset`] = resizedValue
  } else {
    if (isPrimitiveSize(height)) {
      const baseSize = rem(getBaseSize(height))
      baseStyles[`${prefix}-height`] = baseSize
      if (shouldOffset) baseStyles[`${prefix}-offset`] = baseSize
    }
    if (isResponsiveSize(height)) {
      if (typeof height.base !== "undefined") {
        baseStyles[`${prefix}-height`] = rem(height.base)
        if (shouldOffset) baseStyles[`${prefix}-offset`] = rem(height.base)
      }
      for (const key of Object.keys(height)) {
        if (key === "base") continue
        const media = at(minMediaStyles, key)
        media[`${prefix}-height`] = rem(height[key])
        if (shouldOffset) media[`${prefix}-offset`] = rem(height[key])
      }
    }
  }
  if (config?.collapsed) {
    baseStyles[`${prefix}-transform`] = collapsedTransform
    if (mode === "fixed") baseStyles[`${prefix}-offset`] = "0px !important"
    if (resizable) baseStyles[`${prefix}-resize-handle-display`] = "none"
  }
}

const assignPaddingVariables = (
  padding: MantineSpacing | AppShellResponsiveSize | undefined,
  baseStyles: Declarations,
  minMediaStyles: MediaStyles
) => {
  if (isPrimitiveSize(padding)) baseStyles["--app-shell-padding"] = getPaddingValue(getBaseSize(padding))!
  if (isResponsiveSize(padding)) {
    if (padding.base) baseStyles["--app-shell-padding"] = getPaddingValue(padding.base)!
    for (const key of Object.keys(padding)) {
      if (key === "base") continue
      at(minMediaStyles, key)["--app-shell-padding"] = getPaddingValue(padding[key])!
    }
  }
}

export interface AppShellVariablesInput {
  readonly navbar?: AppShellNavbarConfiguration | undefined
  readonly aside?: AppShellAsideConfiguration | undefined
  readonly header?: AppShellHeaderConfiguration | undefined
  readonly footer?: AppShellFooterConfiguration | undefined
  readonly padding?: MantineSpacing | AppShellResponsiveSize | undefined
  readonly mode: "fixed" | "static"
  readonly theme: MantineTheme
  readonly resize?: {
    readonly sizes: AppShellResizeSizes
    readonly enabled: Readonly<Record<AppShellResizeSection, boolean>>
  } | undefined
}

/** Mantine's `getVariables`: the base declarations and the media queries of the layout variables. */
export const getAppShellVariables = (input: AppShellVariablesInput) => {
  const { theme, mode, resize } = input
  const minMediaStyles: MediaStyles = {}
  const maxMediaStyles: MediaStyles = {}
  const baseStyles: Declarations = {}
  if (mode === "static") {
    baseStyles["--app-shell-main-grid-column"] = "1 / -1"
    baseStyles["--app-shell-main-grid-row"] = "2"
  }
  const common = (section: AppShellResizeSection): AssignInput => ({
    baseStyles,
    minMediaStyles,
    maxMediaStyles,
    theme,
    mode,
    resizedSize: resize?.sizes[section],
    resizable: resize?.enabled[section]
  })
  assignNavbarVariables(common("navbar"), input.navbar)
  assignAsideVariables(common("aside"), input.aside)
  assignVerticalVariables("header", common("header"), input.header)
  assignVerticalVariables("footer", common("footer"), input.footer)
  assignPaddingVariables(input.padding, baseStyles, minMediaStyles)
  const minMedia = getSortedBreakpoints(Object.keys(minMediaStyles), theme.breakpoints).map((breakpoint) => ({
    query: `(min-width: ${em(breakpoint.px)})`,
    styles: minMediaStyles[breakpoint.value]!
  }))
  const maxMedia = getSortedBreakpoints(Object.keys(maxMediaStyles), theme.breakpoints).map((breakpoint) => ({
    query: `(max-width: ${em(breakpoint.px)})`,
    styles: maxMediaStyles[breakpoint.value]!
  }))
  return { baseStyles, media: [...minMedia, ...maxMedia] }
}

const isNameCodeUnit = (codeUnit: number) =>
  codeUnit >= 128 || codeUnit === 45 || codeUnit === 95 || (codeUnit >= 48 && codeUnit <= 57) ||
  (codeUnit >= 65 && codeUnit <= 90) || (codeUnit >= 97 && codeUnit <= 122)

/** Mantine's `escapeCssId`: `CSS.escape`, on the server too. */
export const escapeCssId = (value: string): string => {
  let result = ""
  for (let index = 0; index < value.length; index += 1) {
    const codeUnit = value.charCodeAt(index)
    const char = value.charAt(index)
    const digit = codeUnit >= 48 && codeUnit <= 57
    if (codeUnit === 0) result += String.fromCharCode(65533)
    else if (
      (codeUnit >= 1 && codeUnit <= 31) || codeUnit === 127 || (index === 0 && digit) ||
      (index === 1 && digit && value.charCodeAt(0) === 45)
    ) result += `\\${codeUnit.toString(16)} `
    else if (index === 0 && value.length === 1 && codeUnit === 45) result += `\\${char}`
    else if (isNameCodeUnit(codeUnit)) result += char
    else result += `\\${char}`
  }
  return result
}

// ---------------------------------------------------------------------------
// Resize sections (use-app-shell-resize)
// ---------------------------------------------------------------------------

interface ResizeSectionConfig {
  readonly axis: "horizontal" | "vertical"
  readonly orientation: "horizontal" | "vertical"
  readonly sizeVariable: string
  readonly offsetVariable: string
  readonly gridWidthVariable?: string
  readonly safeAreaVariable?: string
  readonly sign: 1 | -1
}

const RESIZE_SECTIONS: Readonly<Record<AppShellResizeSection, ResizeSectionConfig>> = {
  navbar: {
    axis: "horizontal",
    orientation: "vertical",
    sizeVariable: "--app-shell-navbar-width",
    offsetVariable: "--app-shell-navbar-offset",
    gridWidthVariable: "--app-shell-navbar-grid-width",
    sign: 1
  },
  aside: {
    axis: "horizontal",
    orientation: "vertical",
    sizeVariable: "--app-shell-aside-width",
    offsetVariable: "--app-shell-aside-offset",
    gridWidthVariable: "--app-shell-aside-grid-width",
    sign: -1
  },
  header: {
    axis: "vertical",
    orientation: "horizontal",
    sizeVariable: "--app-shell-header-height",
    offsetVariable: "--app-shell-header-offset",
    sign: 1
  },
  footer: {
    axis: "vertical",
    orientation: "horizontal",
    sizeVariable: "--app-shell-footer-height",
    offsetVariable: "--app-shell-footer-offset",
    safeAreaVariable: "--app-shell-footer-safe-area",
    sign: -1
  }
}

const LABELS: Readonly<Record<AppShellResizeSection, string>> = {
  navbar: "Resize navbar",
  aside: "Resize aside",
  header: "Resize header",
  footer: "Resize footer"
}

const KEYBOARD_STEP = 10
const KEYBOARD_SHIFT_STEP = 50
const KEY_DELTAS: Readonly<Record<string, { readonly deltaX: number; readonly deltaY: number }>> = {
  ArrowRight: { deltaX: 1, deltaY: 0 },
  ArrowLeft: { deltaX: -1, deltaY: 0 },
  ArrowDown: { deltaX: 0, deltaY: 1 },
  ArrowUp: { deltaX: 0, deltaY: -1 }
}

const getResizeDelta = (section: AppShellResizeSection, deltaX: number, deltaY: number, dir: "ltr" | "rtl") => {
  const config = RESIZE_SECTIONS[section]
  if (config.axis === "vertical") return deltaY * config.sign
  return deltaX * config.sign * (dir === "rtl" ? -1 : 1)
}

const clampResizeSize = (size: number, min: number | undefined, max: number | undefined, viewportMax: number) => {
  const upperBound = Math.min(max ?? Number.POSITIVE_INFINITY, viewportMax)
  return Math.max(Math.min(min ?? 0, upperBound), Math.min(size, upperBound))
}

const getCollapseState = (size: number, collapseThreshold: number | undefined) =>
  collapseThreshold === undefined ? false : size < collapseThreshold

// ---------------------------------------------------------------------------
// AppShellBehavior: the headless component that owns Mantine's React state
// ---------------------------------------------------------------------------

/** Reports the window's size: once when the root mounts, then on each `resize`. */
export const TrackAppShellViewport = Mount.makeStream(
  "TrackAppShellViewport",
  {},
  (_node: HTMLElement) =>
    Stream.callback<{ readonly width: number; readonly height: number; readonly initial: boolean }>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const view = _node.ownerDocument.defaultView
          if (view === null) return () => {}
          Queue.offerUnsafe(queue, { width: view.innerWidth, height: view.innerHeight, initial: true })
          const listener = () =>
            Queue.offerUnsafe(queue, { width: view.innerWidth, height: view.innerHeight, initial: false })
          view.addEventListener("resize", listener)
          return () => view.removeEventListener("resize", listener)
        }),
        (remove) => Effect.sync(remove)
      )
    )
)

/** Reports the size (px, along the section's axis, without the footer's safe area) of the handle's section. */
export const MeasureAppShellSection = Mount.makeStream(
  "MeasureAppShellSection",
  { args: { section: AppShellResizeSectionName } },
  (node: HTMLElement, { section }) =>
    Stream.callback<number>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const element = node.parentElement
          const view = node.ownerDocument.defaultView
          if (element === null || view === null || typeof view.ResizeObserver === "undefined") return undefined
          const config = RESIZE_SECTIONS[section]
          const measure = () => {
            const rect = element.getBoundingClientRect()
            const inset = config.safeAreaVariable === undefined
              ? 0
              : Number.parseFloat(view.getComputedStyle(element).getPropertyValue(config.safeAreaVariable))
            Queue.offerUnsafe(
              queue,
              (config.axis === "horizontal" ? rect.width : rect.height) - (Number.isFinite(inset) ? inset : 0)
            )
          }
          const observer = new view.ResizeObserver(measure)
          observer.observe(element)
          return observer
        }),
        (observer) => Effect.sync(() => observer?.disconnect())
      )
    )
)

/** Turns off text selection and sets the resize cursor on `body` while a drag lasts, restoring what was there. */
const lockBodyDuringResize = (axis: "horizontal" | "vertical") =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        if (typeof document === "undefined") return undefined
        const style = document.body.style
        const previous = {
          userSelect: style.getPropertyValue("user-select"),
          webkitUserSelect: style.getPropertyValue("-webkit-user-select"),
          cursor: style.getPropertyValue("cursor")
        }
        style.setProperty("user-select", "none")
        style.setProperty("-webkit-user-select", "none")
        style.setProperty("cursor", axis === "horizontal" ? "col-resize" : "row-resize")
        return previous
      }),
      (previous) =>
        Effect.sync(() => {
          if (previous === undefined) return
          const style = document.body.style
          const restore = (property: string, value: string) =>
            value ? style.setProperty(property, value) : style.removeProperty(property)
          restore("user-select", previous.userSelect)
          restore("-webkit-user-select", previous.webkitUserSelect)
          restore("cursor", previous.cursor)
        })
    )
  )

export const AppShellBehaviorProps = Schema.Struct({
  disabled: Schema.optional(Schema.Boolean),
  transitionDuration: Schema.optional(Schema.Number),
  mode: Schema.optional(Schema.Literals(["fixed", "static"])),
  /** `theme.scale`: sizes are in px divided by it, as Mantine's. */
  scale: Schema.optional(Schema.Number),
  resize: Schema.optional(Schema.Struct({
    sections: Schema.Struct({
      navbar: Schema.optional(AppShellResizeSectionOptions),
      aside: Schema.optional(AppShellResizeSectionOptions),
      header: Schema.optional(AppShellResizeSectionOptions),
      footer: Schema.optional(AppShellResizeSectionOptions)
    }),
    sizes: AppShellResizeSizes,
    /** Whether header and footer offset the main content (Mantine's `resizeOffsets`). */
    offsets: Schema.Struct({ header: Schema.Boolean, footer: Schema.Boolean })
  }))
})
export type AppShellBehaviorProps = typeof AppShellBehaviorProps.Type

const Drag = Schema.Struct({
  section: AppShellResizeSectionName,
  pointerId: Schema.Number,
  startSize: Schema.Number,
  startX: Schema.Number,
  startY: Schema.Number,
  size: Schema.Number,
  moved: Schema.Boolean
})

export const AppShellBehaviorModel = Schema.Struct({
  resizing: Schema.Boolean,
  settling: Schema.Boolean,
  resizeKey: Schema.NullOr(Schema.String),
  viewport: Schema.Struct({ width: Schema.Number, height: Schema.Number }),
  measured: Schema.Record(Schema.String, Schema.Number),
  active: Schema.NullOr(AppShellResizeSectionName),
  drag: Schema.NullOr(Drag),
  collapsed: Schema.Record(Schema.String, Schema.Boolean)
})
export type AppShellBehaviorModel = typeof AppShellBehaviorModel.Type

export const AppShellBehaviorMessage = UiSchema.TaggedEnum({
  ChangedSettings: { disabled: Schema.Boolean, transitionDuration: Schema.Number },
  CompletedSettingsWait: {},
  ChangedResizeKey: { key: Schema.String },
  CompletedSettlingWait: {},
  MeasuredViewport: { width: Schema.Number, height: Schema.Number },
  ResizedWindow: { width: Schema.Number, height: Schema.Number },
  CompletedWindowResizeWait: {},
  MeasuredSection: { section: AppShellResizeSectionName, size: Schema.Number },
  PressedHandle: { section: AppShellResizeSectionName, pointerId: Schema.Number, x: Schema.Number, y: Schema.Number },
  MovedHandle: { pointerId: Schema.Number, x: Schema.Number, y: Schema.Number },
  ReleasedHandle: { pointerId: Schema.Number },
  CancelledHandle: { pointerId: Schema.Number },
  PressedEscapeDuringResize: {},
  PressedHandleKey: { section: AppShellResizeSectionName, key: Schema.String, shift: Schema.Boolean },
  DoubleClickedHandle: { section: AppShellResizeSectionName }
})
export type AppShellBehaviorMessage = typeof AppShellBehaviorMessage.Type

export const AppShellBehaviorEvents = UiSchema.TaggedEnum({
  /** A previewed size during a drag (Mantine's `onResize`). */
  Resized: { sizes: AppShellResizeSizes },
  /** A drag or keyboard resize committed (Mantine's `onResizeEnd`). */
  FinishedResize: { sizes: AppShellResizeSizes },
  /** The committed sizes the user asked for: a commit, or a reset without the section. */
  RequestedSizes: { sizes: AppShellResizeSizes },
  /** The size crossed the section's collapse threshold (Mantine's `onCollapseChange`). */
  CrossedCollapseThreshold: { section: AppShellResizeSectionName, collapsed: Schema.Boolean }
})
export type AppShellBehaviorEvents = typeof AppShellBehaviorEvents.Type

/** Mantine's `useResizing` timeout after `disabled` or `transitionDuration` change. */
export const WaitAfterSettingsChange = Command.make(
  "WaitAfterSettingsChange",
  { args: { duration: Schema.Number }, mode: "switch" },
  ({ duration }) => Effect.as(Effect.sleep(Duration.millis(duration)), AppShellBehaviorMessage.CompletedSettingsWait())
)

/** Mantine's `useResizing` 200 ms timeout after a window resize. */
export const WaitAfterWindowResize = Command.make(
  "WaitAfterWindowResize",
  { mode: "switch" },
  () => Effect.as(Effect.sleep(Duration.millis(200)), AppShellBehaviorMessage.CompletedWindowResizeWait())
)

/** Mantine's settling timeout after the committed sizes change. */
export const WaitForSettling = Command.make(
  "WaitForSettling",
  { args: { duration: Schema.Number }, mode: "switch" },
  ({ duration }) => Effect.as(Effect.sleep(Duration.millis(duration)), AppShellBehaviorMessage.CompletedSettlingWait())
)

const resizeKeyOf = (props: AppShellBehaviorProps): string | null =>
  props.resize ? RESIZE_SECTION_NAMES.map((section) => props.resize!.sizes[section] ?? "").join("|") : null

const scaleOf = (props: AppShellBehaviorProps) => props.scale ?? 1

const viewportMaxOf = (props: AppShellBehaviorProps, model: AppShellBehaviorModel, section: AppShellResizeSection) =>
  (RESIZE_SECTIONS[section].axis === "horizontal" ? model.viewport.width : model.viewport.height) / scaleOf(props)

/** Mantine's `getCurrentSize`: the committed size, or the measured one. */
const currentSizeOf = (props: AppShellBehaviorProps, model: AppShellBehaviorModel, section: AppShellResizeSection) =>
  props.resize?.sizes[section] ?? (model.measured[section] ?? 0) / scaleOf(props)

/** The root's inline variables while a drag previews a size (Mantine's `applyPreview`). */
const previewStyle = (props: AppShellBehaviorProps, model: AppShellBehaviorModel): Record<string, string> => {
  const drag = model.drag
  if (drag === null || !drag.moved) return {}
  const config = RESIZE_SECTIONS[drag.section]
  const value = rem(drag.size)
  const offsets = { navbar: true, aside: true, header: true, footer: true, ...props.resize?.offsets }
  const out: Record<string, string> = { [config.sizeVariable]: value }
  if (offsets[drag.section]) out[config.offsetVariable] = value
  if (props.mode === "static" && config.gridWidthVariable) out[config.gridWidthVariable] = value
  return out
}

export const AppShellBehavior = Html.component({
  name: "AppShell",
  props: AppShellBehaviorProps,
  model: AppShellBehaviorModel,
  message: AppShellBehaviorMessage,
  events: AppShellBehaviorEvents,
  reads: { direction: { owner: DirectionProvider, optional: true } },
  restore: false
}).make({
  init: ({ props }) => ({
    resizing: true,
    settling: false,
    resizeKey: resizeKeyOf(props),
    viewport: { width: 0, height: 0 },
    measured: {},
    active: null,
    drag: null,
    collapsed: {}
  }),
  update: ($, message) => {
    const props = $.props
    const dir = $.reads.direction?.direction ?? "ltr"
    const sizes = (): AppShellResizeSizes => props.resize?.sizes ?? {}
    const optionsOf = (section: AppShellResizeSection) => props.resize?.sections[section] ?? {}
    // Mantine's `reportCollapse`: tells the caller only when the state changes.
    const reportCollapse = <S extends { emit: (event: AppShellBehaviorEvents) => S }>(
      step: S,
      collapsed: Record<string, boolean>,
      section: AppShellResizeSection,
      next: boolean
    ): [S, Record<string, boolean>] =>
      collapsed[section] === next
        ? [step, collapsed]
        : [step.emit(AppShellBehaviorEvents.CrossedCollapseThreshold({ section, collapsed: next })), {
          ...collapsed,
          [section]: next
        }]
    const withoutSection = (collapsed: Record<string, boolean>, section: string) => {
      const { [section]: _, ...rest } = collapsed
      return rest
    }
    // Mantine's `endResize` with a size: commit and tell the caller.
    const commit = (
      step: ReturnType<typeof $.evolve>,
      section: AppShellResizeSection,
      size: number
    ) => {
      const next = { ...sizes(), [section]: size }
      return step.emit(AppShellBehaviorEvents.RequestedSizes({ sizes: next }))
        .emit(AppShellBehaviorEvents.FinishedResize({ sizes: next }))
    }
    return AppShellBehaviorMessage.match(message, {
      ChangedSettings: ({ transitionDuration }) =>
        $.evolve({ resizing: true }).run(WaitAfterSettingsChange.make({ duration: transitionDuration || 0 })),
      CompletedSettingsWait: () => $.evolve({ resizing: false }),
      ChangedResizeKey: ({ key }) =>
        key === $.model.resizeKey
          ? $.model
          : $.evolve({ resizeKey: key, settling: true })
            .run(WaitForSettling.make({ duration: props.transitionDuration || 0 })),
      CompletedSettlingWait: () => $.evolve({ settling: false }),
      MeasuredViewport: ({ width, height }) => $.evolve({ viewport: { width, height } }),
      ResizedWindow: ({ width, height }) =>
        $.evolve({ viewport: { width, height }, resizing: true }).run(WaitAfterWindowResize.make({})),
      CompletedWindowResizeWait: () => $.evolve({ resizing: false }),
      MeasuredSection: ({ section, size }) => $.evolve({ measured: (measured) => ({ ...measured, [section]: size }) }),
      PressedHandle: ({ section, pointerId, x, y }) => {
        if ($.model.drag !== null) return $.model
        const startSize = (($.model.measured[section] ?? 0)) / scaleOf(props)
        return $.evolve({
          drag: { section, pointerId, startSize, startX: x, startY: y, size: startSize, moved: false },
          active: section,
          collapsed: (collapsed) => ({
            ...collapsed,
            [section]: getCollapseState(startSize, optionsOf(section).collapseThreshold)
          })
        })
      },
      MovedHandle: ({ pointerId, x, y }) => {
        const drag = $.model.drag
        if (drag === null || drag.pointerId !== pointerId) return $.model
        const options = optionsOf(drag.section)
        const delta = getResizeDelta(drag.section, x - drag.startX, y - drag.startY, dir) / scaleOf(props)
        const rawSize = drag.startSize + delta
        const size = clampResizeSize(rawSize, options.min, options.max, viewportMaxOf(props, $.model, drag.section))
        const step = $.evolve({ drag: { ...drag, moved: true, size } })
          .emit(AppShellBehaviorEvents.Resized({ sizes: { ...sizes(), [drag.section]: size } }))
        const [reported, collapsed] = reportCollapse(
          step,
          $.model.collapsed,
          drag.section,
          getCollapseState(rawSize, options.collapseThreshold)
        )
        return reported.evolve({ collapsed })
      },
      ReleasedHandle: ({ pointerId }) => {
        const drag = $.model.drag
        if (drag === null || drag.pointerId !== pointerId) return $.model
        const step = $.evolve({ drag: null, active: null, collapsed: withoutSection($.model.collapsed, drag.section) })
        return drag.moved ? commit(step, drag.section, drag.size) : step
      },
      CancelledHandle: ({ pointerId }) => {
        const drag = $.model.drag
        if (drag === null || drag.pointerId !== pointerId) return $.model
        // Mantine's `cancelResize`: report the collapse state of the start size, end without a size.
        const [reported] = reportCollapse(
          $.evolve({ drag: null, active: null }),
          $.model.collapsed,
          drag.section,
          getCollapseState(drag.startSize, optionsOf(drag.section).collapseThreshold)
        )
        return reported.evolve({ collapsed: withoutSection($.model.collapsed, drag.section) })
      },
      PressedEscapeDuringResize: () => {
        const drag = $.model.drag
        if (drag === null) return $.model
        const [reported] = reportCollapse(
          $.evolve({ drag: null, active: null }),
          $.model.collapsed,
          drag.section,
          getCollapseState(drag.startSize, optionsOf(drag.section).collapseThreshold)
        )
        return reported.evolve({ collapsed: withoutSection($.model.collapsed, drag.section) })
      },
      PressedHandleKey: ({ section, key, shift }) => {
        const options = optionsOf(section)
        const viewportMax = viewportMaxOf(props, $.model, section)
        const current = currentSizeOf(props, $.model, section)
        let size: number | undefined
        if (key === "Home") size = options.min ?? 0
        else if (key === "End") size = options.max ?? viewportMax
        else {
          const keyDelta = KEY_DELTAS[key]
          if (keyDelta === undefined) return $.model
          const direction = getResizeDelta(section, keyDelta.deltaX, keyDelta.deltaY, dir)
          if (direction === 0) return $.model
          size = current + direction * (shift ? KEYBOARD_SHIFT_STEP : KEYBOARD_STEP)
        }
        // Mantine's `commitKeyboardSize`: init the collapse state, report, then end with the clamped size.
        const initial = { ...$.model.collapsed, [section]: getCollapseState(current, options.collapseThreshold) }
        const [reported] = reportCollapse(
          $.evolve({ active: null }),
          initial,
          section,
          getCollapseState(size, options.collapseThreshold)
        )
        return commit(
          reported.evolve({ collapsed: withoutSection($.model.collapsed, section) }),
          section,
          clampResizeSize(size, options.min, options.max, viewportMax)
        )
      },
      DoubleClickedHandle: ({ section }) => {
        // Mantine's `reset`: clear the committed size.
        const { [section]: _, ...rest } = sizes()
        return $.evolve({}).emit(AppShellBehaviorEvents.RequestedSizes({ sizes: rest }))
      }
    })
  },
  subscriptions: ({ model, props }) => [
    // Mantine's `useIsomorphicEffect` on `disabled` and `transitionDuration` (first run included).
    Subscription.make(
      "settings",
      [props.disabled === true, props.transitionDuration ?? 200],
      ([disabled, transitionDuration]) =>
        Stream.make(AppShellBehaviorMessage.ChangedSettings({ disabled, transitionDuration }))
    ),
    resizeKeyOf(props) !== null &&
    Subscription.make(
      "resizeKey",
      resizeKeyOf(props)!,
      (key) => Stream.make(AppShellBehaviorMessage.ChangedResizeKey({ key }))
    ),
    model.drag !== null &&
    Subscription.make("lockBody", RESIZE_SECTIONS[model.drag.section].axis, lockBodyDuringResize),
    model.drag !== null &&
    HtmlSubscription.onDocument(
      "keydown",
      ({ key }) => key === "Escape" ? AppShellBehaviorMessage.PressedEscapeDuringResize() : undefined,
      { preventDefault: true }
    )
  ],
  parts: (p, model) => {
    const props = p.props
    const dir = p.reads.direction?.direction ?? "ltr"
    const scale = scaleOf(props)
    return {
      /** `data-resizing`: Mantine's `useResizing`, or a drag in progress. */
      resizing: model.resizing || model.settling || model.active !== null,
      /** The root's inline variables while a drag previews a size. */
      preview: previewStyle(props, model),
      dir,
      root: p.part("div", (b) =>
        b.onMount(
          TrackAppShellViewport().pipe(
            Mount.map(({ width, height, initial }) =>
              initial
                ? AppShellBehaviorMessage.MeasuredViewport({ width, height })
                : AppShellBehaviorMessage.ResizedWindow({ width, height })
            )
          )
        )),
      /** Mantine's `AppShellResizeHandle`: the separator's ARIA, data attributes, pointer and key handlers. */
      resizeHandle: p.part("div", (b, section: AppShellResizeSection, sectionId: string) => {
        const config = RESIZE_SECTIONS[section]
        const options = props.resize?.sections[section] ?? {}
        const viewportPx = config.axis === "horizontal" ? model.viewport.width : model.viewport.height
        const viewportMax = viewportPx / scale
        const effectiveMax = Math.min(options.max ?? viewportMax, viewportMax)
        const committed = props.resize?.sizes[section]
        const measured = model.measured[section] === undefined ? undefined : model.measured[section]! / scale
        const drag = model.drag?.section === section && model.drag.moved ? model.drag : null
        const currentValue = drag !== null
          ? drag.size
          : committed !== undefined && viewportPx > 0
          ? Math.min(committed, viewportMax)
          : committed ?? measured
        return b
          .attrs({
            role: "separator",
            tabindex: "0",
            "aria-label": options.label ?? LABELS[section],
            "aria-controls": sectionId,
            "aria-orientation": config.orientation,
            "aria-valuemin": String(options.min ?? 0),
            "aria-valuemax": String(Math.round(effectiveMax)),
            "aria-valuenow": currentValue !== undefined ? String(Math.round(currentValue)) : undefined,
            "data-section": section,
            "data-orientation": config.orientation,
            "data-active": model.active === section ? "true" : undefined
          })
          .on(
            "pointerdown",
            ({ button, pointerId, x, y }) =>
              button === 0 && model.drag === null
                ? AppShellBehaviorMessage.PressedHandle({ section, pointerId, x, y })
                : undefined,
            { capturePointer: true }
          )
          .on("pointermove", ({ pointerId, x, y }) => AppShellBehaviorMessage.MovedHandle({ pointerId, x, y }))
          .on("pointerup", ({ pointerId }) => AppShellBehaviorMessage.ReleasedHandle({ pointerId }))
          .on("pointercancel", ({ pointerId }) => AppShellBehaviorMessage.CancelledHandle({ pointerId }))
          .on("keydown", ({ key, shift }) => {
            if (key === "Home" || key === "End") {
              return AppShellBehaviorMessage.PressedHandleKey({ section, key, shift })
            }
            const keyDelta = KEY_DELTAS[key]
            if (keyDelta === undefined || getResizeDelta(section, keyDelta.deltaX, keyDelta.deltaY, dir) === 0) {
              return undefined
            }
            return AppShellBehaviorMessage.PressedHandleKey({ section, key, shift })
          }, { preventDefault: true })
          .on("dblclick", () => AppShellBehaviorMessage.DoubleClickedHandle({ section }))
          .onMount(
            MeasureAppShellSection({ section }).pipe(
              Mount.map((size) => AppShellBehaviorMessage.MeasuredSection({ section, size }))
            )
          )
      })
    }
  }
})

// ---------------------------------------------------------------------------
// AppShell
// ---------------------------------------------------------------------------

export interface AppShellOptions<Msg> extends BoxProps, StylesApiProps<AppShellSelector>, ThemeProps {
  readonly navbar?: AppShellNavbarConfiguration | undefined
  readonly aside?: AppShellAsideConfiguration | undefined
  readonly header?: AppShellHeaderConfiguration | undefined
  readonly footer?: AppShellFooterConfiguration | undefined
  /** Padding of the main section: a theme key, px or CSS, or one per breakpoint. Defaults to `0`. */
  readonly padding?: MantineSpacing | AppShellResponsiveSize | undefined
  /** Borders on header, navbar, aside and footer. Defaults to `true`. */
  readonly withBorder?: boolean | undefined
  /** Duration of the collapse transition, ms. Defaults to `200`. */
  readonly transitionDuration?: number | undefined
  readonly transitionTimingFunction?: string | undefined
  /** z-index of header and footer; navbar and aside get one more. Defaults to `getDefaultZIndex("app")`. */
  readonly zIndex?: string | number | undefined
  /** `alt` puts navbar and aside beside header and footer. */
  readonly layout?: "default" | "alt" | undefined
  /** Renders main only. */
  readonly disabled?: boolean | undefined
  /** Header, aside and footer get `right-scroll-bar-position` to stay put when scroll is locked. Defaults to `true`. */
  readonly offsetScrollbars?: boolean | undefined
  /** `fixed` (the default) or `static` (CSS grid). */
  readonly mode?: "fixed" | "static" | undefined
  /** Resizable sections, as Mantine's `resize={useAppShellResize(…)}`. */
  readonly resize?: AppShellResizeOptions<Msg> | undefined
  /** Selector of the layout variables, as `MantineProvider`'s `cssVariablesSelector`. Defaults to `:root`. */
  readonly cssVariablesSelector?: string | undefined
  readonly id?: string | undefined
  readonly variant?: string | undefined
  /** Names this child among its parent's `AppShell`s. */
  readonly key?: string | undefined
  /** The shell's content; gets the settings its parts take as `appShell`. */
  readonly children?: ((appShell: AppShellContext) => View.Input<Msg>) | undefined
}

/** What the parts read from their shell (Mantine's AppShell context). */
export interface AppShellContext {
  readonly getStyles: GetStyles<AppShellSelector>
  readonly theme: MantineTheme
  readonly withBorder: boolean
  readonly zIndex: string | number
  readonly disabled: boolean
  readonly offsetScrollbars: boolean
  readonly mode: "fixed" | "static"
  readonly resizable: Readonly<Record<AppShellResizeSection, boolean>>
  /** Applies the resize handle's behavior to a builder. */
  readonly resizeHandle: <B extends Html.Element<any, any, any, HTMLDivElement, "div">>(
    builder: B,
    section: AppShellResizeSection,
    sectionId: string
  ) => B
}

const defaultProps = {
  withBorder: true,
  padding: 0,
  transitionDuration: 200,
  transitionTimingFunction: "ease",
  zIndex: getDefaultZIndex("app"),
  mode: "fixed"
} as const

export const appShellVars = (
  _theme: unknown,
  { transitionDuration, transitionTimingFunction }: Pick<AppShellOptions<unknown>, "transitionDuration" | "transitionTimingFunction">
) => ({
  root: {
    "--app-shell-transition-duration": `${transitionDuration}ms`,
    "--app-shell-transition-timing-function": transitionTimingFunction,
    "--app-shell-resize-handle-size": undefined
  }
})

/** Marks a section rendered while the shell is `disabled`: the root drops it, as Mantine renders `null`. */
const DISABLED_MARK = "data-mantine-app-shell-disabled"

const withoutDisabled = <N>(nodes: ReadonlyArray<N>): Array<N> =>
  nodes.flatMap((node: any) => {
    if (node?._tag !== "Element") return [node]
    if (node.attrs?.[DISABLED_MARK] !== undefined) return []
    return [{ ...node, children: withoutDisabled(node.children ?? []) }]
  })

export const AppShell = <Msg>(h: Html.H<Msg>, options: AppShellOptions<Msg> = {}): View.Child<Msg, never> => {
  const props = useProps("AppShell", defaultProps as Partial<AppShellOptions<Msg>>, options)
  const { theme } = props
  const mode = props.mode ?? "fixed"
  const resize = props.resize
  const offsetScrollbars = props.offsetScrollbars ?? true
  const getStyles = createStyles<AppShellSelector, typeof props>({
    name: "AppShell",
    classes: AppShellClasses,
    props,
    varsResolver: appShellVars
  })
  const id = props.id ?? h.id("mantine-AppShell", props.key)
  const enabled = {
    navbar: resize?.navbar !== undefined,
    aside: resize?.aside !== undefined,
    header: resize?.header !== undefined,
    footer: resize?.footer !== undefined
  }
  const headerOffset = mode === "static" ? true : props.header?.offset ?? true
  const footerOffset = mode === "static" ? true : props.footer?.offset ?? true
  const { baseStyles, media } = getAppShellVariables({
    navbar: props.navbar,
    aside: props.aside,
    header: props.header,
    footer: props.footer,
    padding: props.padding,
    mode,
    theme,
    resize: resize ? { sizes: resize.sizes ?? {}, enabled } : undefined
  })
  const selector = resize || mode === "static" ? `#${escapeCssId(id)}` : props.cssVariablesSelector ?? ":root"
  const css = stylesToString({ selector, styles: baseStyles, media })
  const behaviorProps: AppShellBehaviorProps = {
    disabled: props.disabled === true,
    transitionDuration: props.transitionDuration ?? 200,
    mode,
    scale: theme.scale,
    ...(resize
      ? {
        resize: {
          sections: {
            ...(resize.navbar ? { navbar: resize.navbar } : {}),
            ...(resize.aside ? { aside: resize.aside } : {}),
            ...(resize.header ? { header: resize.header } : {}),
            ...(resize.footer ? { footer: resize.footer } : {})
          },
          sizes: resize.sizes ?? {},
          offsets: { header: headerOffset, footer: footerOffset }
        }
      }
      : {})
  }
  return AppShellBehavior(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: behaviorProps,
    onEmit: {
      Resized: ({ sizes }) => resize?.onResize?.(sizes),
      FinishedResize: ({ sizes }) => resize?.onResizeEnd?.(sizes),
      RequestedSizes: ({ sizes }) => resize?.onSizesChange?.(sizes),
      CrossedCollapseThreshold: ({ section, collapsed }) => resize?.onCollapseChange?.(section, collapsed)
    },
    view: (appShell) => {
      const context: AppShellContext = {
        getStyles,
        theme,
        withBorder: props.withBorder ?? true,
        zIndex: props.zIndex ?? getDefaultZIndex("app"),
        disabled: props.disabled === true,
        offsetScrollbars,
        mode,
        resizable: enabled,
        resizeHandle: (builder, section, sectionId) => appShell.resizeHandle(builder, section, sectionId) as any
      }
      const root = applyBox(h.div, getStyles("root", { style: appShell.preview }), {
        variant: props.variant,
        mod: [{ resizing: appShell.resizing, layout: props.layout, disabled: props.disabled, mode }, props.mod],
        box: props,
        theme,
        attrs: { id }
      })
      return appShell.root(root)
        .forward((node) => {
          const element = View.build(node, [])
          return { ...element, children: withoutDisabled(element.children) as typeof element.children }
        })
        .children(InlineStyles(h, css), props.children?.(context)) as unknown as View.Child<Msg, never>
    }
  }) as View.Child<Msg, never>
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

export interface AppShellPartOptions extends BoxProps, StylesApiProps<AppShellSelector>, ThemeProps {
  /** The shell's settings, from `AppShell`'s `children` closure (Mantine's AppShell context). */
  readonly appShell: AppShellContext
  readonly variant?: string | undefined
}

export interface AppShellSectionPartOptions extends AppShellPartOptions {
  /** Overrides the shell's `withBorder`. */
  readonly withBorder?: boolean | undefined
  /** Overrides the shell's `zIndex`. */
  readonly zIndex?: string | number | undefined
  readonly id?: string | undefined
}

type SectionTag = "header" | "nav" | "aside" | "footer"

const sectionPart = <T extends SectionTag>(
  name: string,
  section: AppShellResizeSection,
  tag: T,
  zeroRight: boolean,
  zIndexVar: (zIndex: string | number) => string
) =>
<Msg>(h: Html.H<Msg>, options: AppShellSectionPartOptions): BoxElement<Msg, T> => {
  const props = useProps(name, null, options)
  const ctx = props.appShell
  const sectionStyles = mergeStylesApi<AppShellSelector>(undefined, props)
  const resolved = ctx.getStyles(section, {
    className: cx(zeroRight && ctx.offsetScrollbars && "right-scroll-bar-position", props.className),
    style: { ...sectionStyles.styles?.[section], ...props.style }
  })
  const className = cx(resolved.className, sectionStyles.classNames?.[section])
  const resizable = ctx.resizable[section]
  const sectionId = props.id ?? (resizable ? h.id(`mantine-AppShell-${section}`) : undefined)
  const element = applyBox(
    boxElement(h, tag),
    {
      ...resolved,
      className,
      style: { ...resolved.style, [`--app-shell-${section}-z-index`]: zIndexVar(props.zIndex ?? ctx.zIndex) }
    },
    {
      variant: props.variant,
      mod: [{ "with-border": props.withBorder ?? ctx.withBorder }, props.mod],
      box: props,
      theme: ctx.theme,
      attrs: { id: sectionId, [DISABLED_MARK]: ctx.disabled ? "" : undefined }
    }
  )
  if (!resizable || ctx.disabled) return element
  // The handle comes after the caller's children.
  return element.forward((node) => {
    const built = View.build(node, [])
    const handle = View.build(ctx.resizeHandle(styled(h.div, ctx.getStyles, "resizeHandle"), section, sectionId!), [])
    return { ...built, children: [...built.children, handle] as typeof built.children }
  }) as BoxElement<Msg, T>
}

export const AppShellHeader = sectionPart("AppShellHeader", "header", "header", true, (z) => z.toString())
export const AppShellNavbar = sectionPart("AppShellNavbar", "navbar", "nav", false, (z) => `calc(${z} + 1)`)
export const AppShellAside = sectionPart("AppShellAside", "aside", "aside", true, (z) => `calc(${z} + 1)`)
export const AppShellFooter = sectionPart("AppShellFooter", "footer", "footer", true, (z) => z.toString())

export const AppShellMain = <Msg>(h: Html.H<Msg>, options: AppShellPartOptions): BoxElement<Msg, "main"> => {
  const props = useProps("AppShellMain", null, options)
  const ctx = props.appShell
  const own = mergeStylesApi<AppShellSelector>(undefined, props)
  const resolved = ctx.getStyles("main", {
    className: cx(own.classNames?.main, props.className),
    style: { ...own.styles?.main, ...props.style }
  })
  return applyBox(boxElement(h, "main"), resolved, {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: ctx.theme
  })
}

export interface AppShellSectionOptions<T extends Html.ContainerTag = "div"> extends AppShellPartOptions {
  readonly component?: T | undefined
  /** Takes the remaining space of the navbar or aside. */
  readonly grow?: boolean | undefined
}

/** Mantine's `AppShell.Section`: a part of the navbar or aside. */
export const AppShellSection = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: AppShellSectionOptions<T>
): BoxElement<Msg, T> => {
  const props = useProps("AppShellResizeSectionName", null, options)
  const ctx = props.appShell
  const own = mergeStylesApi<AppShellSelector>(undefined, props)
  const resolved = ctx.getStyles("section", {
    className: cx(own.classNames?.section, props.className),
    style: { ...own.styles?.section, ...props.style }
  })
  return applyBox(boxElement(h, props.component ?? ("div" as T)), resolved, {
    variant: props.variant,
    mod: [{ grow: props.grow }, props.mod],
    box: props,
    theme: ctx.theme
  })
}
