// @vitest-environment happy-dom
import { Toolbar as MToolbar } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { Window } from "happy-dom"
import type { ReactElement } from "react"
import {
  isToggleGroupItemActive,
  Toolbar,
  type ToolbarContext,
  ToolbarDivider,
  ToolbarGroup,
  type ToolbarItem,
  type ToolbarOptions,
  ToolbarToggle,
  ToolbarToggleGroup,
  type ToolbarToggleGroupValue,
  ToolbarToggleItem,
  toggleGroupItemChange
} from "../src/components/Toolbar.ts"
import { m, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

const window = new Window()

/**
 * Mantine's `useToolbarNavigation` effect, run on Mantine's server HTML: the
 * first enabled toggle (no `active` one yet) gets `tabindex="0"`, the other
 * enabled ones `-1`. The kit renders that roving tab stop from the first
 * render, so the port is compared with Mantine as mounted. (A local helper:
 * `test/parity.ts` has no hook to run an effect on Mantine's side.)
 */
const mountMantine = (html: string): string => {
  const document = new window.DOMParser().parseFromString(`<body>${html}</body>`, "text/html")
  for (const toolbar of Array.from(document.querySelectorAll("[role=toolbar]")) as Array<any>) {
    const items = Array.from(toolbar.querySelectorAll("[data-toolbar-toggle]:not([data-disabled])")) as Array<any>
    items.forEach((item, index) => item.setAttribute("tabindex", index === 0 ? "0" : "-1"))
  }
  return document.body.innerHTML as string
}

const expectToolbarParity = (port: (h: Html.H<never>) => unknown, mantine: ReactElement) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = mountMantine(renderMantine(mantine))
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), normalizeMantine(mantineHtml))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

const items: ReadonlyArray<ToolbarItem> = [{ value: "b" }, { value: "i" }]

/** A toolbar with two toggles, with the same root props on both sides. */
const basic = (root: Record<string, unknown>, toggle: Record<string, unknown> = {}) =>
  expectToolbarParity(
    (h) =>
      Toolbar(h, {
        ...(root as any),
        items,
        children: (toolbar: ToolbarContext) => [
          ToolbarToggle(h, { toolbar, value: "b", active: true, ...toggle }).children("B"),
          ToolbarToggle(h, { toolbar, value: "i" }).children("I")
        ]
      }),
    m(MToolbar, root, m(MToolbar.Toggle, { active: true, ...toggle }, "B"), m(MToolbar.Toggle, null, "I"))
  )

describe("Toolbar parity", () => {
  const roots: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["aria-label", { "aria-label": "Formatting" }],
    ["vertical", { orientation: "vertical" }],
    ["without border", { withBorder: false }],
    ["size sm", { size: "sm" }],
    ["size xl radius md", { size: "xl", radius: "md" }],
    ["numeric size and radius", { size: 40, radius: 0 }],
    ["light red", { variant: "light", color: "red" }],
    ["outline shade", { variant: "outline", color: "grape.3" }],
    ["css color", { color: "#ff00aa" }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }],
    ["style props", { mt: "md", px: 20, className: "extra", style: { opacity: 0.5 }, id: "tb" }],
    ["responsive style props", { mt: { base: "xs", md: "xl" }, w: { sm: 200, lg: "30rem" } }],
    ["mod", { mod: { kind: "x" } }],
    ["unstyled", { unstyled: true }],
    [
      "Styles API on root and toggle",
      {
        classNames: { root: "r", toggle: "t" },
        styles: { root: { color: "red" }, toggle: { margin: "1px" } },
        attributes: { toggle: { "data-x": "1" } }
      }
    ]
  ]
  for (const [name, root] of roots) it.effect(name, () => basic(root))

  const toggles: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["inactive toggle", { active: false }],
    ["disabled toggle", { disabled: true }],
    ["autoWidth", { autoWidth: true }],
    ["toggle Styles API and box props", {
      className: "c",
      style: { color: "red" },
      classNames: { toggle: "own" },
      styles: { toggle: { padding: "2px" } },
      mt: 4,
      mod: { x: 1 },
      "aria-label": "Bold"
    }]
  ]
  for (const [name, toggle] of toggles) {
    it.effect(name, () =>
      expectToolbarParity(
        (h) =>
          Toolbar(h, {
            items: [{ value: "b", disabled: toggle.disabled === true }, { value: "i" }],
            children: (toolbar) => [
              ToolbarToggle(h, { toolbar, value: "b", ...(toggle as any) }).children("B"),
              ToolbarToggle(h, { toolbar, value: "i" }).children("I")
            ]
          }),
        m(MToolbar, null, m(MToolbar.Toggle, toggle, "B"), m(MToolbar.Toggle, null, "I"))
      ))
  }

  it.effect("toggle as a link", () =>
    expectToolbarParity(
      (h) =>
        Toolbar(h, {
          items,
          children: (toolbar) => [
            ToolbarToggle(h, { toolbar, value: "b", component: h.a.attr("href", "/b") }).children("B"),
            ToolbarToggle(h, { toolbar, value: "i", component: "a" }).attr("href", "/i").children("I")
          ]
        }),
      m(
        MToolbar,
        null,
        m(MToolbar.Toggle, { component: "a", href: "/b" }, "B"),
        m(MToolbar.Toggle, { component: "a", href: "/i" }, "I")
      )
    ))

  it.effect("toggle renderRoot", () =>
    expectToolbarParity(
      (h) =>
        Toolbar(h, {
          items: [{ value: "b" }],
          children: (toolbar) =>
            ToolbarToggle(h, { toolbar, value: "b", renderRoot: (root) => root.attr("title", "t") }).children("B")
        }),
      m(MToolbar, null, m(MToolbar.Toggle, { renderRoot: (props: object) => m("button", { ...props, title: "t" }) }, "B"))
    ))

  it.effect("group and dividers", () =>
    expectToolbarParity(
      (h) =>
        Toolbar(h, {
          items,
          classNames: { group: "g", divider: "d" },
          children: (toolbar) => [
            ToolbarGroup(h, { toolbar, "aria-label": "Text", className: "own", mt: 2 }).children(
              ToolbarToggle(h, { toolbar, value: "b" }).children("B")
            ),
            ToolbarDivider(h, { toolbar, styles: { divider: { margin: "3px" } } }),
            ToolbarDivider(h, { toolbar, "aria-orientation": "horizontal" }),
            ToolbarToggle(h, { toolbar, value: "i" }).children("I")
          ]
        }),
      m(
        MToolbar,
        { classNames: { group: "g", divider: "d" } },
        m(MToolbar.Group, { "aria-label": "Text", className: "own", mt: 2 }, m(MToolbar.Toggle, null, "B")),
        m(MToolbar.Divider, { styles: { divider: { margin: "3px" } } }),
        m(MToolbar.Divider, { "aria-orientation": "horizontal" }),
        m(MToolbar.Toggle, null, "I")
      )
    ))

  it.effect("vertical divider", () =>
    expectToolbarParity(
      (h) =>
        Toolbar(h, {
          orientation: "vertical",
          items: [{ value: "b" }],
          children: (toolbar) => [ToolbarToggle(h, { toolbar, value: "b" }).children("B"), ToolbarDivider(h, { toolbar })]
        }),
      m(MToolbar, { orientation: "vertical" }, m(MToolbar.Toggle, null, "B"), m(MToolbar.Divider))
    ))

  const groups: ReadonlyArray<[string, ToolbarToggleGroupValue<never>, Record<string, unknown>]> = [
    ["single group", { type: "single", value: "center" }, { type: "single", value: "center" }],
    ["single group, none", { type: "single", value: null }, { type: "single", value: null }],
    ["multiple group", { type: "multiple", value: ["left", "right"] }, { type: "multiple", value: ["left", "right"] }]
  ]
  for (const [name, group, mantineGroup] of groups) {
    it.effect(name, () =>
      expectToolbarParity(
        (h) =>
          Toolbar(h, {
            items: [{ value: "left" }, { value: "center", disabled: true }, { value: "right" }],
            children: (toolbar) =>
              ToolbarToggleGroup(h, { toolbar, group, className: "tg" }).children(
                ToolbarToggleItem(h, { toolbar, group, value: "left", autoWidth: true }).children("L"),
                ToolbarToggleItem(h, { toolbar, group, value: "center" }).children("C"),
                ToolbarToggleItem(h, { toolbar, group, value: "right", "aria-label": "Right" }).children("R")
              )
          }),
        m(
          MToolbar,
          null,
          m(
            MToolbar.ToggleGroup,
            { ...mantineGroup, className: "tg" },
            m(MToolbar.ToggleItem, { value: "left", autoWidth: true }, "L"),
            m(MToolbar.ToggleItem, { value: "center", disabled: true }, "C"),
            m(MToolbar.ToggleItem, { value: "right", "aria-label": "Right" }, "R")
          )
        )
      ))
  }

  it.effect("disabled toggle group", () =>
    expectToolbarParity(
      (h) => {
        const group = { type: "single", value: "left" } as const
        return Toolbar(h, {
          items: [{ value: "b" }, { value: "left", group: "align" }, { value: "right", group: "align" }],
          groups: [{ value: "align", disabled: true }],
          children: (toolbar) => [
            ToolbarToggle(h, { toolbar, value: "b" }).children("B"),
            ToolbarToggleGroup(h, { toolbar, group }).children(
              ToolbarToggleItem(h, { toolbar, group, value: "left" }).children("L"),
              ToolbarToggleItem(h, { toolbar, group, value: "right" }).children("R")
            )
          ]
        })
      },
      m(
        MToolbar,
        null,
        m(MToolbar.Toggle, null, "B"),
        m(
          MToolbar.ToggleGroup,
          { type: "single", value: "left", disabled: true },
          m(MToolbar.ToggleItem, { value: "left" }, "L"),
          m(MToolbar.ToggleItem, { value: "right" }, "R")
        )
      )
    ))
})

describe("Toolbar toggle group values", () => {
  it("single: picks a value, or null for the active one", () => {
    const single = { type: "single", value: "a", onChange: (value: string | null) => value } as const
    assert.isTrue(isToggleGroupItemActive(single, "a"))
    assert.strictEqual(toggleGroupItemChange(single, "a"), null)
    assert.strictEqual(toggleGroupItemChange(single, "b"), "b")
  })
  it("multiple: adds or removes the value", () => {
    const multiple = { type: "multiple", value: ["a"], onChange: (value: ReadonlyArray<string>) => value.join(",") } as const
    assert.isFalse(isToggleGroupItemActive(multiple, "b"))
    assert.strictEqual(toggleGroupItemChange(multiple, "b"), "a,b")
    assert.strictEqual(toggleGroupItemChange(multiple, "a"), "")
  })
})

const Message = UiSchema.TaggedEnum({
  ClickedBold: {},
  PickedAlign: { align: Schema.NullOr(Schema.String) },
  PickedMarks: { marks: Schema.Array(Schema.String) }
})

const Model = Schema.Struct({
  bold: Schema.Boolean,
  align: Schema.NullOr(Schema.String),
  marks: Schema.Array(Schema.String)
})

const makeEditor = (options: Partial<Pick<ToolbarOptions<unknown>, "orientation" | "loop">> = {}) =>
  Html.component({ name: "Editor", model: Model, message: Message }).make({
    init: () => ({ bold: false, align: "left", marks: [] }),
    update: ($, message) =>
      Message.match(message, {
        ClickedBold: () => $.evolve({ bold: (bold) => !bold }),
        PickedAlign: ({ align }) => $.evolve({ align }),
        PickedMarks: ({ marks }) => $.evolve({ marks })
      }),
    view: (h, model) => {
      const align: ToolbarToggleGroupValue<typeof Message.Type> = {
        type: "single",
        value: model.align,
        onChange: (value) => Message.PickedAlign({ align: value })
      }
      const marks: ToolbarToggleGroupValue<typeof Message.Type> = {
        type: "multiple",
        value: model.marks,
        onChange: (value) => Message.PickedMarks({ marks: value })
      }
      return h.div(
        Toolbar(h, {
          "aria-label": "Formatting",
          ...options,
          items: [
            { value: "bold" },
            { value: "italic", disabled: true },
            { value: "left" },
            { value: "right" },
            { value: "sup" },
            { value: "sub" }
          ],
          children: (toolbar) => [
            ToolbarToggle(h, { toolbar, value: "bold", active: model.bold, onPress: Message.ClickedBold() })
              .children("Bold"),
            ToolbarToggle(h, { toolbar, value: "italic" }).children("Italic"),
            ToolbarToggleGroup(h, { toolbar, group: align }).children(
              ToolbarToggleItem(h, { toolbar, group: align, value: "left" }).children("Left"),
              ToolbarToggleItem(h, { toolbar, group: align, value: "right" }).children("Right")
            ),
            ToolbarToggleGroup(h, { toolbar, group: marks }).children(
              ToolbarToggleItem(h, { toolbar, group: marks, value: "sup" }).children("Sup"),
              ToolbarToggleItem(h, { toolbar, group: marks, value: "sub" }).children("Sub")
            )
          ]
        }),
        h.output.attr("aria-label", "state").children(`${model.bold}|${model.align}|${model.marks.join("+")}`)
      )
    }
  })

const button = (name: string) => HtmlLocator.role("button", { name })
const state = HtmlLocator.label("state")

/** What the kit's FocusItem Command focused, by text: an `Html.Host` that records focus. */
const focused: Array<string> = []
const RecordingHost = Layer.succeed(Html.Host, {
  focus: (element) => {
    // TestHost's nodes are plain records; the toggles hold one text child.
    const node = element as unknown as { readonly children: ReadonlyArray<{ readonly text?: string }> }
    focused.push(node.children.map((child) => child.text ?? "").join(""))
  },
  blur: () => undefined,
  scrollIntoView: () => undefined,
  measure: () => ({ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 }),
  select: () => undefined,
  requestSubmit: () => false,
  showPicker: () => false
})

it.layer(Layer.merge(TestHost.layer(), RecordingHost), { buildPerTest: true })("Toolbar behaviour", (it) => {
  it.effect("presses: a toggle sends onPress, items ask their group for a value", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeEditor(), {})
      yield* play.expect(button("Bold")).toHaveAttribute("aria-pressed", "false")
      yield* play.click(button("Bold"))
      yield* play.expect(state).toHaveText("true|left|")
      yield* play.expect(button("Bold")).toHaveAttribute("aria-pressed", "true")
      yield* play.expect(button("Italic")).toBeDisabled()
      // Single: another value, then the active one again clears it.
      yield* play.click(button("Right"))
      yield* play.expect(state).toHaveText("true|right|")
      yield* play.expect(button("Right")).toHaveAttribute("data-active", "true")
      yield* play.click(button("Right"))
      yield* play.expect(state).toHaveText("true|null|")
      // Multiple: adds, then removes.
      yield* play.click(button("Sup"))
      yield* play.click(button("Sub"))
      yield* play.expect(state).toHaveText("true|null|sup+sub")
      yield* play.click(button("Sup"))
      yield* play.expect(state).toHaveText("true|null|sub")
    }))

  it.effect("one tab stop; the arrow keys skip disabled toggles and wrap; Home and End", () =>
    Effect.gen(function*() {
      focused.length = 0
      const play = yield* HtmlPlay.make(makeEditor(), {})
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
      yield* play.expect(button("Left")).toHaveAttribute("tabindex", "-1")
      yield* play.expect(button("Italic")).toHaveAttribute("tabindex", "-1")
      yield* play.focus(button("Bold"))
      yield* play.keydown(button("Bold"), "ArrowRight")
      yield* play.expect(button("Left")).toHaveAttribute("tabindex", "0")
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "-1")
      assert.strictEqual(focused.at(-1), "Left")
      yield* play.keydown(button("Left"), "End")
      yield* play.expect(button("Sub")).toHaveAttribute("tabindex", "0")
      yield* play.keydown(button("Sub"), "ArrowRight")
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
      yield* play.keydown(button("Bold"), "ArrowLeft")
      yield* play.expect(button("Sub")).toHaveAttribute("tabindex", "0")
      yield* play.keydown(button("Sub"), "Home")
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
      // Down does nothing in a horizontal toolbar.
      yield* play.keydown(button("Bold"), "ArrowDown")
      yield* play.expectIgnored()
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
      assert.deepStrictEqual(focused, ["Left", "Sub", "Bold", "Sub", "Bold"])
    }))

  it.effect("vertical toolbar moves with Down and Up; loop: false stops at the ends", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeEditor({ orientation: "vertical", loop: false }), {})
      yield* play.expect(HtmlLocator.role("toolbar")).toHaveAttribute("aria-orientation", "vertical")
      yield* play.keydown(button("Bold"), "ArrowRight")
      yield* play.expectIgnored()
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
      yield* play.keydown(button("Bold"), "ArrowDown")
      yield* play.expect(button("Left")).toHaveAttribute("tabindex", "0")
      yield* play.keydown(button("Left"), "ArrowUp")
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
      yield* play.keydown(button("Bold"), "ArrowUp")
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "0")
    }))

  it.effect("focusing a toggle makes it the tab stop", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeEditor(), {})
      yield* play.focus(button("Right"))
      yield* play.expect(button("Right")).toHaveAttribute("tabindex", "0")
      yield* play.expect(button("Bold")).toHaveAttribute("tabindex", "-1")
    }))
})
