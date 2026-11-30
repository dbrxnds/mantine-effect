import {
  AppShell as MAppShell,
  AppShellAside as MAppShellAside,
  AppShellFooter as MAppShellFooter,
  AppShellHeader as MAppShellHeader,
  AppShellMain as MAppShellMain,
  AppShellNavbar as MAppShellNavbar,
  AppShellSection as MAppShellSection,
  useAppShellResize
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { DirectionProvider } from "@effect/ui-kit"
import { Effect, Schema } from "effect"
import { createElement, type ReactElement } from "react"
import {
  AppShell,
  AppShellAside,
  AppShellBehavior,
  AppShellBehaviorEvents,
  AppShellBehaviorMessage,
  type AppShellContext,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  AppShellNavbar,
  type AppShellOptions,
  AppShellSection,
  escapeCssId,
  MeasureAppShellSection,
  TrackAppShellViewport,
  WaitAfterSettingsChange,
  WaitAfterWindowResize,
  WaitForSettling
} from "../src/components/AppShell.ts"
import { expectParity, m, parseRules, renderEffect, renderMantine } from "./parity.ts"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Shell = Omit<AppShellOptions<never>, "children" | "resize">

/** The full set of parts, on both sides. */
const portParts = (h: Html.H<never>) => (appShell: AppShellContext) => [
  AppShellHeader(h, { appShell }).children("Header"),
  AppShellNavbar(h, { appShell }).children(
    AppShellSection(h, { appShell, grow: true }).children("Links"),
    AppShellSection(h, { appShell }).children("Footer links")
  ),
  AppShellAside(h, { appShell }).children("Aside"),
  AppShellFooter(h, { appShell }).children("Footer"),
  AppShellMain(h, { appShell }).children("Main")
]

const mantineParts = [
  m(MAppShellHeader, null, "Header"),
  m(MAppShellNavbar, null, m(MAppShellSection, { grow: true }, "Links"), m(MAppShellSection, null, "Footer links")),
  m(MAppShellAside, null, "Aside"),
  m(MAppShellFooter, null, "Footer"),
  m(MAppShellMain, null, "Main")
]

/**
 * The layout variables. Mantine writes them for `:root` or `#<root id>`,
 * selectors test/parity.ts doesn't apply (it applies `.class` rules), so the
 * `<style>` text is compared here: the rules of both, with the root's id
 * replaced by `ROOT`.
 */
const layoutRules = (html: string) => {
  const id = /class="[^"]*mantine-AppShell-root[^"]*"[^>]*\bid="([^"]+)"|\bid="([^"]+)"[^>]*class="[^"]*mantine-AppShell-root/
    .exec(html)
  const rootId = id?.[1] ?? id?.[2]
  const css = [...html.matchAll(/<style data-mantine-styles="inline">([\s\S]*?)<\/style>/g)].map((match) => match[1]).join("")
  const rules = parseRules(css).map((rule) => ({
    ...rule,
    selector: rootId === undefined ? rule.selector : rule.selector.split(`#${escapeCssId(rootId)}`).join("#ROOT")
  }))
  return rules
}

const expectLayoutParity = (
  port: (h: Html.H<never>) => unknown,
  mantine: ReactElement
): Effect.Effect<void> =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.isAbove(layoutRules(mantineHtml).length, 0)
      assert.deepStrictEqual(layoutRules(portHtml), layoutRules(mantineHtml))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

const both = (title: string, shell: Shell) =>
  describe(title, () => {
    it.effect("DOM", () =>
      expectParity(
        (h) => AppShell(h, { ...shell, children: portParts(h) }),
        m(MAppShell, shell, ...mantineParts)
      ))
    it.effect("layout variables", () =>
      expectLayoutParity(
        (h) => AppShell(h, { ...shell, children: portParts(h) }),
        m(MAppShell, shell, ...mantineParts)
      ))
  })

// ---------------------------------------------------------------------------
// Parity
// ---------------------------------------------------------------------------

describe("AppShell parity", () => {
  both("default", {})
  both("primitive sizes", {
    header: { height: 60 },
    navbar: { width: 300, breakpoint: "sm" },
    aside: { width: "20rem", breakpoint: "md" },
    footer: { height: "4rem" },
    padding: "md"
  })
  both("responsive sizes", {
    header: { height: { base: 50, md: 70, "40em": 60 } },
    navbar: { width: { base: 200, sm: 250, lg: 300 }, breakpoint: "sm" },
    aside: { width: { md: 300, xl: 400 }, breakpoint: 900 },
    footer: { height: { base: 40, sm: "3rem" } },
    padding: { base: "xs", sm: 0, lg: "xl" }
  })
  both("base-only objects are primitive", {
    header: { height: { base: 48 } },
    navbar: { width: { base: 220 }, breakpoint: "xs" },
    padding: { base: 12 }
  })
  both("collapsed mobile (fixed)", {
    navbar: { width: 300, breakpoint: "sm", collapsed: { mobile: true } },
    aside: { width: 300, breakpoint: "lg", collapsed: { mobile: true } }
  })
  both("collapsed desktop (fixed)", {
    navbar: { width: 300, breakpoint: "sm", collapsed: { desktop: true } },
    aside: { width: 300, breakpoint: "md", collapsed: { desktop: true, mobile: true } }
  })
  both("header and footer collapsed, without offset", {
    header: { height: 60, collapsed: true, offset: false },
    footer: { height: { base: 50, md: 60 }, collapsed: true, offset: false }
  })
  both("static mode", {
    mode: "static",
    header: { height: 60, collapsed: true },
    navbar: { width: { base: 200, md: 300 }, breakpoint: "sm", collapsed: { desktop: true } },
    aside: { width: 250, breakpoint: "md", collapsed: { mobile: true } },
    footer: { height: 40, offset: false },
    padding: "lg"
  })
  both("static mode, open sections", {
    mode: "static",
    navbar: { width: 300, breakpoint: "sm" },
    aside: { width: 300, breakpoint: "md" }
  })
  both("alt layout, no border, z-index, transitions", {
    layout: "alt",
    withBorder: false,
    zIndex: 300,
    transitionDuration: 500,
    transitionTimingFunction: "linear",
    header: { height: 60 }
  })
  both("offsetScrollbars off", { offsetScrollbars: false })
  both("disabled", { disabled: true, header: { height: 60 }, navbar: { width: 200, breakpoint: "sm" } })
  both("root styles api, style props, id, mod", {
    id: "shell",
    className: "c",
    style: { color: "red" },
    classNames: { root: "r", header: "hh", navbar: "nn", main: "mm", section: "ss" },
    styles: { header: { color: "blue" }, main: { padding: "1px" } },
    mod: { app: true },
    variant: "v",
    p: "md"
  })
  both("theme breakpoints in em and numeric breakpoint", {
    navbar: { width: 300, breakpoint: "62em", collapsed: { mobile: true, desktop: true } },
    aside: { width: 300, breakpoint: 1000 }
  })

  it.effect("parts: own options, Styles API, style props", () =>
    expectParity(
      (h) =>
        AppShell(h, {
          withBorder: false,
          children: (appShell) => [
            AppShellHeader(h, { appShell, withBorder: false, zIndex: 50, className: "x", px: "md", mod: "h" }).children(
              "H"
            ),
            AppShellNavbar(h, { appShell, zIndex: "var(--z)", classNames: { navbar: "own" }, styles: { navbar: { color: "red" } } })
              .children(AppShellSection(h, { appShell, component: "section", grow: true, mt: 4 }).children("S")),
            AppShellAside(h, { appShell, id: "a", withBorder: true }).children("A"),
            AppShellFooter(h, { appShell, style: { color: "blue" } }).children("F"),
            AppShellMain(h, { appShell, className: "main", classNames: { main: "mc" } }).children("M")
          ]
        }),
      m(
        MAppShell,
        { withBorder: false },
        m(MAppShellHeader, { withBorder: false, zIndex: 50, className: "x", px: "md", mod: "h" }, "H"),
        m(
          MAppShellNavbar,
          { zIndex: "var(--z)", classNames: { navbar: "own" }, styles: { navbar: { color: "red" } } },
          m(MAppShellSection, { component: "section", grow: true, mt: 4 }, "S")
        ),
        m(MAppShellAside, { id: "a", withBorder: true }, "A"),
        m(MAppShellFooter, { style: { color: "blue" } }, "F"),
        m(MAppShellMain, { className: "main", classNames: { main: "mc" } }, "M")
      )
    ))
})

// ---------------------------------------------------------------------------
// Resizable sections
// ---------------------------------------------------------------------------

interface ResizeCase {
  readonly navbar?: object
  readonly aside?: object
  readonly header?: object
  readonly footer?: object
  readonly sizes?: Record<string, number>
}

const MantineResizable = (props: { readonly shell: object; readonly resize: ResizeCase }) => {
  const { sizes, ...options } = props.resize
  const resize = useAppShellResize({ ...options, initialSizes: sizes } as any)
  return m(MAppShell, { ...props.shell, resize }, ...mantineParts)
}

const resizable = (title: string, shell: Shell, resize: ResizeCase) =>
  describe(title, () => {
    const port = (h: Html.H<never>) => AppShell(h, { ...shell, resize: resize as any, children: portParts(h) })
    const mantine = createElement(MantineResizable, { shell, resize })
    it.effect("DOM", () => expectParity(port, mantine))
    it.effect("layout variables", () => expectLayoutParity(port, mantine))
  })

describe("AppShell resize parity", () => {
  resizable("navbar with a committed size", {
    navbar: { width: 300, breakpoint: "sm" },
    header: { height: 60 }
  }, { navbar: { min: 100, max: 500 }, sizes: { navbar: 250 } })
  resizable("every section, no committed size, labels", {
    header: { height: 60 },
    navbar: { width: 300, breakpoint: "sm" },
    aside: { width: 200, breakpoint: "md" },
    footer: { height: 40 }
  }, {
    navbar: { label: "Drag navbar" },
    aside: { min: 120 },
    header: {},
    footer: { max: 90 }
  })
  resizable("collapsed sections hide their handles", {
    header: { height: 60, collapsed: true },
    navbar: { width: 300, breakpoint: "sm", collapsed: { desktop: true, mobile: true } },
    aside: { width: 200, breakpoint: "md", collapsed: { desktop: true } },
    footer: { height: 40, collapsed: true }
  }, { navbar: {}, aside: {}, header: {}, footer: {}, sizes: { aside: 220, header: 70, footer: 30 } })
  resizable("disabled drops the sections and their handles", { disabled: true, navbar: { width: 300, breakpoint: "sm" } }, {
    navbar: {},
    sizes: { navbar: 200 }
  })
  resizable("static mode with sizes", {
    mode: "static",
    header: { height: 60, offset: false },
    navbar: { width: 300, breakpoint: "sm" },
    aside: { width: 200, breakpoint: "md" },
    footer: { height: 40 }
  }, { navbar: {}, aside: {}, footer: {}, sizes: { navbar: 280, aside: 180, header: 64, footer: 50 } })
})

// ---------------------------------------------------------------------------
// Behavior: Mantine's useResizing and useAppShellResize
// ---------------------------------------------------------------------------

// Story.make is typed for components with a view; the behavior is headless.
const Behavior = AppShellBehavior as unknown as Parameters<typeof Story.make>[0]

const behaviorProps = {
  transitionDuration: 300,
  disabled: false,
  mode: "fixed" as const,
  scale: 1,
  resize: {
    sections: { navbar: { min: 100, max: 400, collapseThreshold: 150 }, header: {} },
    sizes: { navbar: 250 },
    offsets: { header: true, footer: true }
  }
}

describe("AppShellBehavior story", () => {
  it.effect("data-resizing: on at first, off once the transition duration has passed", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      assert.isTrue(s.model.resizing)
      assert.deepStrictEqual(s.subscriptions.filter((key) => key.startsWith("settings")), ["settings:false,300"])
      s.subscription("settings:false,300", AppShellBehaviorMessage.ChangedSettings({ disabled: false, transitionDuration: 300 }))
        .expectExact(WaitAfterSettingsChange)
      assert.deepStrictEqual(s.pending[0]!.command.args, { duration: 300 })
      s.resolve(WaitAfterSettingsChange, AppShellBehaviorMessage.CompletedSettingsWait())
      assert.isFalse(s.model.resizing)
    }))

  it.effect("a window resize turns data-resizing on for 200ms", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.send(AppShellBehaviorMessage.CompletedSettingsWait())
      s.send(AppShellBehaviorMessage.MeasuredViewport({ width: 1000, height: 800 }))
      assert.isFalse(s.model.resizing)
      assert.deepStrictEqual(s.model.viewport, { width: 1000, height: 800 })
      s.send(AppShellBehaviorMessage.ResizedWindow({ width: 900, height: 800 })).expectExact(WaitAfterWindowResize)
      assert.isTrue(s.model.resizing)
      s.resolve(WaitAfterWindowResize, AppShellBehaviorMessage.CompletedWindowResizeWait())
      assert.isFalse(s.model.resizing)
    }))

  it.effect("new committed sizes settle for the transition duration", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      assert.strictEqual(s.model.resizeKey, "250|||")
      s.send(AppShellBehaviorMessage.ChangedResizeKey({ key: "250|||" }))
      assert.isFalse(s.model.settling)
      s.send(AppShellBehaviorMessage.ChangedResizeKey({ key: "300|||" })).expectExact(WaitForSettling)
      assert.isTrue(s.model.settling)
      s.resolve(WaitForSettling, AppShellBehaviorMessage.CompletedSettlingWait())
      assert.isFalse(s.model.settling)
    }))

  it.effect("a drag previews, reports the collapse threshold, and commits on release", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.send(AppShellBehaviorMessage.MeasuredViewport({ width: 1000, height: 800 }))
      s.send(AppShellBehaviorMessage.MeasuredSection({ section: "navbar", size: 250 }))
      s.send(AppShellBehaviorMessage.PressedHandle({ section: "navbar", pointerId: 1, x: 250, y: 10 }))
      assert.strictEqual(s.model.active, "navbar")
      // Another pointer is ignored.
      s.send(AppShellBehaviorMessage.MovedHandle({ pointerId: 2, x: 0, y: 0 }))
      assert.isFalse(s.model.drag!.moved)
      s.send(AppShellBehaviorMessage.MovedHandle({ pointerId: 1, x: 120, y: 10 }))
      // 250 - 130 = 120: clamped to min 100? no, 120 > 100; below the 150 threshold.
      assert.strictEqual(s.model.drag!.size, 120)
      s.emitted(AppShellBehaviorEvents.Resized({ sizes: { navbar: 120 } }))
      s.emitted(AppShellBehaviorEvents.CrossedCollapseThreshold({ section: "navbar", collapsed: true }))
      s.send(AppShellBehaviorMessage.MovedHandle({ pointerId: 1, x: 900, y: 10 }))
      assert.strictEqual(s.model.drag!.size, 400)
      s.emitted(AppShellBehaviorEvents.Resized({ sizes: { navbar: 400 } }))
      s.emitted(AppShellBehaviorEvents.CrossedCollapseThreshold({ section: "navbar", collapsed: false }))
      s.send(AppShellBehaviorMessage.ReleasedHandle({ pointerId: 1 }))
      assert.isNull(s.model.drag)
      assert.isNull(s.model.active)
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 400 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 400 } }))
    }))

  it.effect("a press without a move commits nothing", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.send(AppShellBehaviorMessage.MeasuredSection({ section: "navbar", size: 250 }))
      s.send(AppShellBehaviorMessage.PressedHandle({ section: "navbar", pointerId: 1, x: 0, y: 0 }))
      s.send(AppShellBehaviorMessage.ReleasedHandle({ pointerId: 1 }))
      assert.isNull(s.model.active)
    }))

  it.effect("Escape and pointercancel cancel the drag and report the start size's collapse state", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.send(AppShellBehaviorMessage.MeasuredViewport({ width: 1000, height: 800 }))
      s.send(AppShellBehaviorMessage.MeasuredSection({ section: "navbar", size: 250 }))
      s.send(AppShellBehaviorMessage.PressedHandle({ section: "navbar", pointerId: 1, x: 250, y: 0 }))
      assert.deepStrictEqual(s.subscriptions.filter((key) => key.includes("keydown") || key.startsWith("lockBody")).length, 2)
      s.send(AppShellBehaviorMessage.MovedHandle({ pointerId: 1, x: 100, y: 0 }))
      s.emitted(AppShellBehaviorEvents.Resized({ sizes: { navbar: 100 } }))
      s.emitted(AppShellBehaviorEvents.CrossedCollapseThreshold({ section: "navbar", collapsed: true }))
      s.send(AppShellBehaviorMessage.PressedEscapeDuringResize())
      s.emitted(AppShellBehaviorEvents.CrossedCollapseThreshold({ section: "navbar", collapsed: false }))
      assert.isNull(s.model.drag)
      assert.deepStrictEqual(s.subscriptions.filter((key) => key.includes("keydown")), [])
      s.send(AppShellBehaviorMessage.PressedHandle({ section: "navbar", pointerId: 3, x: 250, y: 0 }))
      s.send(AppShellBehaviorMessage.CancelledHandle({ pointerId: 3 }))
      assert.isNull(s.model.drag)
    }))

  it.effect("keyboard: arrows step by 10 (50 with Shift), Home and End go to the limits", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.send(AppShellBehaviorMessage.MeasuredViewport({ width: 1000, height: 800 }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "navbar", key: "ArrowRight", shift: false }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 260 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 260 } }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "navbar", key: "ArrowLeft", shift: true }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 200 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 200 } }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "navbar", key: "Home", shift: false }))
      s.emitted(AppShellBehaviorEvents.CrossedCollapseThreshold({ section: "navbar", collapsed: true }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 100 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 100 } }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "navbar", key: "End", shift: false }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 400 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 400 } }))
      // The header grows downwards: ArrowDown adds, ArrowLeft does nothing.
      s.send(AppShellBehaviorMessage.MeasuredSection({ section: "header", size: 60 }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "header", key: "ArrowDown", shift: false }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 250, header: 70 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 250, header: 70 } }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "header", key: "ArrowLeft", shift: false }))
    }))

  it.effect("right to left: a horizontal drag and the arrows run the other way", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.shared(DirectionProvider, { direction: "rtl" })
      s.send(AppShellBehaviorMessage.MeasuredViewport({ width: 1000, height: 800 }))
      s.send(AppShellBehaviorMessage.PressedHandleKey({ section: "navbar", key: "ArrowLeft", shift: false }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: { navbar: 260 } }))
      s.emitted(AppShellBehaviorEvents.FinishedResize({ sizes: { navbar: 260 } }))
      s.send(AppShellBehaviorMessage.MeasuredSection({ section: "navbar", size: 250 }))
      s.send(AppShellBehaviorMessage.PressedHandle({ section: "navbar", pointerId: 1, x: 500, y: 0 }))
      s.send(AppShellBehaviorMessage.MovedHandle({ pointerId: 1, x: 450, y: 0 }))
      assert.strictEqual(s.model.drag!.size, 300)
      s.emitted(AppShellBehaviorEvents.Resized({ sizes: { navbar: 300 } }))
    }))

  it.effect("the preview sets the size, offset and (static) grid width on the root", () =>
    Effect.sync(() => {
      const drag = { section: "navbar" as const, pointerId: 1, startSize: 250, startX: 0, startY: 0, size: 320, moved: true }
      const model = { ...Story.start(Behavior, behaviorProps).model, drag, active: "navbar" }
      const parts = Story.parts(AppShellBehavior as any, { model, props: { ...behaviorProps, mode: "static" } }) as any
      assert.isTrue(parts.resizing)
      assert.deepStrictEqual(parts.preview, {
        "--app-shell-navbar-width": "calc(20rem * var(--mantine-scale))",
        "--app-shell-navbar-offset": "calc(20rem * var(--mantine-scale))",
        "--app-shell-navbar-grid-width": "calc(20rem * var(--mantine-scale))"
      })
      const header = { ...drag, section: "header" as const, size: 80 }
      const noOffset = { ...behaviorProps, resize: { ...behaviorProps.resize, offsets: { header: false, footer: true } } }
      const headerParts = Story.parts(AppShellBehavior as any, { model: { ...model, drag: header }, props: noOffset }) as any
      assert.deepStrictEqual(headerParts.preview, { "--app-shell-header-height": "calc(5rem * var(--mantine-scale))" })
    }))

  it.effect("double click resets the section's committed size", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Behavior, behaviorProps)
      s.send(AppShellBehaviorMessage.DoubleClickedHandle({ section: "navbar" }))
      s.emitted(AppShellBehaviorEvents.RequestedSizes({ sizes: {} }))
    }))
})

// ---------------------------------------------------------------------------
// Behavior in a tree: the caller owns the sizes
// ---------------------------------------------------------------------------

const HarnessMessage = UiSchema.TaggedEnum({
  ChangedSizes: { navbar: Schema.optional(Schema.Number) },
  ResizedShell: { navbar: Schema.optional(Schema.Number) },
  CollapsedNavbar: { collapsed: Schema.Boolean }
})

const Harness = Html.component({
  name: "AppShellHarness",
  model: Schema.Struct({ navbar: Schema.optional(Schema.Number), log: Schema.Array(Schema.String) }),
  message: HarnessMessage
}).make({
  init: () => ({ navbar: 250, log: [] }),
  update: {
    ChangedSizes: ($, { navbar }) => $.evolve({ navbar, log: (log) => [...log, `sizes:${navbar}`] }),
    ResizedShell: ($, { navbar }) => $.evolve({ log: (log) => [...log, `preview:${navbar}`] }),
    CollapsedNavbar: ($, { collapsed }) => $.evolve({ log: (log) => [...log, `collapsed:${collapsed}`] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      AppShell(h, {
        navbar: { width: 300, breakpoint: "sm" },
        resize: {
          navbar: { min: 100, max: 400, collapseThreshold: 150 },
          ...(model.navbar === undefined ? {} : { sizes: { navbar: model.navbar } }),
          onSizesChange: ({ navbar }) => HarnessMessage.ChangedSizes(navbar === undefined ? {} : { navbar }),
          onResize: ({ navbar }) => HarnessMessage.ResizedShell(navbar === undefined ? {} : { navbar }),
          onCollapseChange: (_, collapsed) => HarnessMessage.CollapsedNavbar({ collapsed })
        },
        children: (appShell) => [
          AppShellNavbar(h, { appShell }).children("Navbar"),
          AppShellMain(h, { appShell }).children("Main")
        ]
      })
    )
})

const handle = HtmlLocator.role("separator", { name: "Resize navbar" })
const log = HtmlLocator.role("status")
const pointer = { button: 0, shift: false, ctrl: false, alt: false, meta: false, pointerId: 7, pointerType: "mouse" }

it.layer(TestHost.layer(), { buildPerTest: true })("AppShell behaviour", (it) => {
  it.effect("drags the navbar's handle: preview on the root, then the caller's sizes", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.mounted(TrackAppShellViewport, { width: 1200, height: 800, initial: true })
      yield* play.mounted(MeasureAppShellSection, 250)
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "250")
      yield* play.expect(handle).toHaveAttribute("aria-valuemax", "400")
      yield* play.fire(handle, "pointerdown", { ...pointer, x: 250, y: 5 })
      yield* play.expect(handle).toHaveAttribute("data-active", "true")
      yield* play.fire(handle, "pointermove", { ...pointer, x: 330, y: 5 })
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "330")
      yield* play.expect(Locator.className("mantine-AppShell-root")).toHaveStyle({
        "--app-shell-navbar-width": "calc(20.625rem * var(--mantine-scale))"
      })
      yield* play.expect(log).toHaveText("preview:330")
      yield* play.fire(handle, "pointerup", { ...pointer, x: 330, y: 5 })
      yield* play.expect(log).toHaveText("preview:330,sizes:330")
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "330")
    }))

  it.effect("keys and double click on the handle", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.mounted(TrackAppShellViewport, { width: 1200, height: 800, initial: true })
      yield* play.keydown(handle, "ArrowRight", { shift: true })
      yield* play.expect(log).toHaveText("sizes:300")
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "300")
      yield* play.keydown(handle, "Home")
      yield* play.expect(log).toHaveText("sizes:300,collapsed:true,sizes:100")
      yield* play.fire(handle, "dblclick", pointer)
      yield* play.expect(log).toHaveText("sizes:300,collapsed:true,sizes:100,sizes:undefined")
    }))
})
