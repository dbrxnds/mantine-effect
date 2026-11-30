// @vitest-environment happy-dom
import { Breadcrumbs as MBreadcrumbs, Pill as MPill, PillGroup as MPillGroup, Timeline as MTimeline } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { Breadcrumbs } from "../src/components/Breadcrumbs.ts"
import { Pill, PillGroup } from "../src/components/Pill.ts"
import { Timeline, TimelineItem } from "../src/components/Timeline.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/** Parity, minus attributes Mantine leaks onto the DOM through `...others` (PillGroup's `gap`). */
const expectParityDropping = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  leaked: ReadonlyArray<string>
) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
      nodes.map((node) =>
        typeof node === "string" ? node : {
          ...node,
          attrs: Object.fromEntries(Object.entries(node.attrs).filter(([key]) => !leaked.includes(key))),
          children: strip(node.children)
        }
      )
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

describe("Timeline parity", () => {
  const items = [
    { title: "Created", bullet: "1" },
    { title: "Reviewed", lineVariant: "dashed" },
    { color: "red", radius: "xs" },
    { title: "Shipped", active: true }
  ] as const
  const timelineCases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["active 1", { active: 1 }],
    ["active reversed", { active: 1, reverseActive: true }],
    ["right, sizes, color", { active: 2, align: "right", bulletSize: 24, lineWidth: 2, color: "teal", radius: "sm" }],
    ["autoContrast", { active: 0, color: "yellow.2", autoContrast: true }],
    ["style props and styles api", {
      mt: "md",
      className: "extra",
      classNames: { itemTitle: "t", item: "i" },
      styles: { itemBody: { color: "red" } }
    }]
  ]
  for (const [name, props] of timelineCases) {
    it.effect(name, () =>
      expectParity(
        (h) => Timeline(h, { ...props, items: items.map((item, i) => ({ ...item, children: `c${i}` })) } as any),
        m(MTimeline, props, ...items.map((item, i) => m(MTimeline.Item, { ...item, key: i }, `c${i}`)))
      ))
  }
  it.effect("item Styles API, class and style", () =>
    expectParity(
      (h) =>
        Timeline(h, {
          active: 0,
          items: [{ className: "it", style: { color: "blue" }, classNames: { itemBullet: "b" }, mod: { x: 1 }, children: "c" }]
        }),
      m(MTimeline, { active: 0 }, m(MTimeline.Item, { className: "it", style: { color: "blue" }, classNames: { itemBullet: "b" }, mod: { x: 1 } }, "c"))
    ))
  it.effect("lone TimelineItem", () =>
    expectParity(
      (h) =>
        h.div.class("m_43657ece mantine-Timeline-root").attr("data-align", "left").children(
          TimelineItem(h, { title: "T", active: true, lineActive: true, align: "left" }).children("c")
        ),
      m(MTimeline, { active: 0 }, m(MTimeline.Item, { title: "T", lineActive: true }, "c"))
    ))
})

describe("Breadcrumbs parity", () => {
  it.effect("default", () =>
    expectParity(
      (h) => Breadcrumbs(h, { items: [h.a.attr("href", "/").class("x").children("Home"), "Text", h.a.attr("href", "/b").children("B")] }),
      m(MBreadcrumbs, null, m("a", { href: "/", className: "x" }, "Home"), "Text", m("a", { href: "/b" }, "B"))
    ))
  it.effect("separator and margin", () =>
    expectParity(
      (h) => Breadcrumbs(h, { separator: "→", separatorMargin: "md", items: ["a", ["b", null, "c"]], mt: 4, className: "bc" }),
      m(MBreadcrumbs, { separator: "→", separatorMargin: "md", mt: 4, className: "bc" }, "a", ["b", null, "c"])
    ))
  it.effect("one item and Styles API", () =>
    expectParity(
      (h) => Breadcrumbs(h, { items: ["only"], classNames: { breadcrumb: "c" } }),
      m(MBreadcrumbs, { classNames: { breadcrumb: "c" } }, "only")
    ))
})

describe("Pill parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["size radius", { size: "lg", radius: "xs" }],
    ["contrast", { variant: "contrast" }],
    ["with remove", { withRemoveButton: true }],
    ["with remove disabled", { withRemoveButton: true, disabled: true, radius: "md" }],
    ["remove button props", { withRemoveButton: true, removeButtonProps: { "aria-label": "Remove", className: "rm", size: "xs" } }],
    ["style props", { mt: 4, className: "extra", classNames: { label: "l" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Pill(h, props as any).children("React"), m(MPill, props, "React")))
  }
})

describe("PillGroup parity", () => {
  it.effect("group size reaches pills", () =>
    expectParity(
      (h) =>
        PillGroup(h, { size: "lg", disabled: true }).children(
          Pill(h, { group: { size: "lg", disabled: true } }).children("a"),
          Pill(h, { size: "xs", group: { size: "lg", disabled: true } }).children("b")
        ),
      m(MPillGroup, { size: "lg", disabled: true }, m(MPill, null, "a"), m(MPill, { size: "xs" }, "b"))
    ))
  it.effect("default", () => expectParity((h) => PillGroup(h), m(MPillGroup)))
  it.effect("gap", () =>
    expectParityDropping((h) => PillGroup(h, { gap: "md", mt: 2 }), m(MPillGroup, { gap: "md", mt: 2 }), ["gap"]))
  it.effect("numeric gap", () =>
    expectParityDropping((h) => PillGroup(h, { gap: 4, size: "sm" }), m(MPillGroup, { gap: 4, size: "sm" }), ["gap"]))
})

const Message = UiSchema.TaggedEnum({ RemovedTag: { tag: Schema.String } })

const Tags = Html.component({
  name: "Tags",
  model: Schema.Struct({ tags: Schema.Array(Schema.String) }),
  message: Message
}).make({
  init: () => ({ tags: ["react", "effect"] }),
  update: ($, message) => ({ tags: $.model.tags.filter((tag) => tag !== message.tag) }),
  view: (h, model) =>
    PillGroup(h).children(
      model.tags.map((tag) =>
        Pill(h, {
          withRemoveButton: true,
          removeButtonProps: { attrs: { "aria-hidden": undefined, "data-testid": `remove-${tag}` } },
          onRemove: Message.RemovedTag({ tag })
        }).children(tag)
      )
    )
})

describe("Pill behaviour", () => {
  it.effect("the remove button sends onRemove", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Tags, {})
      s.expect(Locator.text("react")).toExist()
        .click(Locator.testId("remove-react"))
        .expect(Locator.text("react")).toHaveCount(0)
        .expect(Locator.text("effect")).toExist()
    }))
})
