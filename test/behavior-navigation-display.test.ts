// @vitest-environment happy-dom
// The group's display components: Highlight, Indicator, Timeline,
// Breadcrumbs, Anchor, Marquee and Table hold no state, so their scenarios
// change their props (and press what's inside them) and compare each render.
import {
  Anchor as MAnchor,
  Breadcrumbs as MBreadcrumbs,
  Highlight as MHighlight,
  Indicator as MIndicator,
  Marquee as MMarquee,
  Table as MTable,
  Timeline as MTimeline
} from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { createElement } from "react"
import { behaviorParity, click, fill, key, type Scenario } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

/**
 * The component starts with `variants[0]`'s props; each step presses the
 * button that switches to the next variant.
 */
const variantsScenario = (
  variants: ReadonlyArray<Record<string, unknown>>,
  mantine: (props: Record<string, unknown>, set: Parameters<Scenario["mantine"]>[1]) => ReturnType<Scenario["mantine"]>,
  port: (M: any, h: any, props: Record<string, unknown>, set: Parameters<Scenario["port"]>[3]) => unknown,
  extra: Partial<Scenario> = {}
): Scenario => ({
  initial: { variant: 0 },
  mantine: (s, set) =>
    m(
      "div",
      null,
      ...variants.map((_, i) => m("button", { type: "button", key: i, "data-variant": i, onClick: () => set("variant")(i) }, String(i))),
      mantine(variants[s.variant as number]!, set)
    ),
  port: (M, h, s, set) =>
    h.div.children(
      ...variants.map((_, i) => h.button.attrs({ type: "button", "data-variant": String(i) }).on("click", set("variant")(i)).children(String(i))),
      port(M, h, variants[s.variant as number]!, set) as any
    ),
  steps: variants.slice(1).map((_, i) => click(`[data-variant="${i + 1}"]`)),
  ...extra
})

const SENTENCE = "The quick brown fox jumps over the lazy dog, café and Café; a.b(c)"

describe("behavior parity: Highlight", () => {
  it.live("highlights follow the props", () =>
    behaviorParity(variantsScenario(
      [
        { highlight: "" },
        { highlight: "the" },
        { highlight: ["fox", "DOG"] },
        { highlight: [{ text: "quick", color: "blue" }, { text: "lazy" }], color: "teal" },
        { highlight: "the", wholeWord: true },
        { highlight: "he", wholeWord: true },
        { highlight: "The", caseInsensitive: false },
        { highlight: "cafe" },
        { highlight: "cafe", accentInsensitive: false },
        { highlight: "a.b(c)" },
        { highlight: ["o", "ov", "over"] },
        { highlight: "o", highlightStyles: { fontWeight: 700, backgroundColor: "pink" } }
      ],
      (props) => m(MHighlight, props as any, SENTENCE),
      (M, h, props) => M.Highlight(h, { ...props, children: SENTENCE }),
      { steps: styled(["font-weight", "background-color"], Array.from({ length: 11 }, (_, i) => click(`[data-variant="${i + 1}"]`))) }
    )))

  it.live("highlights what is typed", () =>
    behaviorParity({
      initial: { query: "" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m("input", { "aria-label": "Query", value: s.query, onChange: (event: any) => set("query")(event.currentTarget.value) }),
          m(MHighlight, { highlight: s.query as string }, SENTENCE)
        ),
      port: (M, h, s, set) =>
        h.div.children(
          h.input.attrs({ "aria-label": "Query", value: s.query as string }).on("input", ({ value }: { value: string }) => set("query")(value)),
          M.Highlight(h, { highlight: s.query as string, children: SENTENCE })
        ),
      steps: [fill("input", "o"), fill("input", "ov"), fill("input", "caf"), fill("input", "x"), fill("input", ""), fill("input", " ")]
    }))
})

describe("behavior parity: Indicator", () => {
  it.live("the label, maxValue, showZero, disabled and processing follow the props", () =>
    behaviorParity(variantsScenario(
      [
        { label: 0 },
        { label: 0, showZero: true },
        { label: 1 },
        { label: 120, maxValue: 99 },
        { label: 99, maxValue: 99 },
        { label: "New", processing: true, withBorder: true },
        { label: "New", disabled: true },
        {},
        { position: "bottom-start", offset: 4, size: 12, inline: true, color: "red", radius: "xs" },
        { label: "0" }
      ],
      (props) => m(MIndicator, props as any, m("span", null, "Inbox")),
      (M, h, props) => M.Indicator(h, props).children(h.span.children("Inbox"))
    )))
})

describe("behavior parity: Timeline", () => {
  const items = ["Created", "Reviewed", "Merged", "Released"]
  const timeline = (props: Record<string, unknown>, set: any) =>
    m(
      MTimeline,
      props as any,
      ...items.map((title, i) =>
        m(MTimeline.Item, { key: title, title, bullet: m("button", { type: "button", "data-bullet": i, onClick: () => set("bullet")(i) }, String(i)) }, `${title} text`)
      )
    )
  it.live("the active item follows the props, and bullets can be pressed", () =>
    behaviorParity(variantsScenario(
      [{ active: -1 }, { active: 0 }, { active: 2 }, { active: 3 }, { active: 1, reverseActive: true }, { active: 9 }, { active: 1, align: "right", color: "grape", lineWidth: 3, bulletSize: 30 }],
      timeline,
      (M, h, props, set) =>
        M.Timeline(h, {
          ...props,
          items: items.map((title, i) => ({
            title,
            bullet: h.button.attrs({ type: "button", "data-bullet": String(i) }).on("click", set("bullet")(i)).children(String(i)),
            children: `${title} text`
          }))
        }),
      { steps: [click('[data-variant="1"]'), click('[data-variant="2"]'), click("[data-bullet]", 3), click('[data-variant="3"]'), click('[data-variant="4"]'), click('[data-variant="5"]'), click('[data-variant="6"]'), click("[data-bullet]", 0)] }
    )))
})

describe("behavior parity: Breadcrumbs and Anchor", () => {
  const crumbs = ["Home", "Docs", "Breadcrumbs"]
  it.live("crumbs come and go, links can be pressed", () =>
    behaviorParity(variantsScenario(
      [{ count: 3 }, { count: 1 }, { count: 2, separator: "→", separatorMargin: "md" }, { count: 0 }, { count: 3 }],
      ({ count, ...props }, set) =>
        m(
          MBreadcrumbs,
          props as any,
          ...crumbs.slice(0, count as number).map((crumb, i) =>
            m(MAnchor, { key: crumb, href: `#${crumb}`, onClick: (event: any) => (event.preventDefault(), set("crumb")(crumb)), underline: i === 0 ? "always" : "hover" }, crumb)
          )
        ),
      (M, h, { count, ...props }, set) =>
        M.Breadcrumbs(h, {
          ...props,
          items: crumbs.slice(0, count as number).map((crumb, i) =>
            M.Anchor(h, { href: `#${crumb}`, underline: i === 0 ? "always" : "hover" }).on("click", set("crumb")(crumb), { preventDefault: true }).children(crumb)
          )
        }),
      {
        steps: [
          click("a", 1),
          click('[data-variant="1"]'),
          click("a"),
          click('[data-variant="2"]'),
          key("Enter", { focus: "a" }),
          click('[data-variant="3"]'),
          click('[data-variant="4"]'),
          click("a", 2)
        ]
      }
    )))

  it.live("Anchor's underline, size and color follow the props", () =>
    behaviorParity(variantsScenario(
      [{}, { underline: "never" }, { underline: "not-hover", c: "red", size: "lg" }, { underline: "always", fw: 700, inherit: true }, { underline: "hover", truncate: true, lineClamp: 2 }],
      (props, set) => m(MAnchor, { ...props, href: "#a", onClick: (event: any) => (event.preventDefault(), set("pressed")(true)) }, "Link"),
      (M, h, props, set) => M.Anchor(h, { ...props, href: "#a" }).on("click", set("pressed")(true), { preventDefault: true }).children("Link"),
      { steps: [click("a"), click('[data-variant="1"]'), click('[data-variant="2"]'), click('[data-variant="3"]'), click('[data-variant="4"]'), click("a")] }
    )))
})

describe("behavior parity: Marquee", () => {
  it.live("props switch the root's data and variables; each copy's content can be pressed", () =>
    behaviorParity(variantsScenario(
      [
        {},
        { reverse: true, pauseOnHover: true },
        { orientation: "vertical", repeat: 2, duration: 5000, gap: "xl" },
        { fadeEdges: false, repeat: 6 },
        { fadeEdgeColor: "red", fadeEdgeSize: "20%", gap: 12 }
      ],
      (props, set) => m(MMarquee, props as any, m("button", { type: "button", "data-logo": "", onClick: () => set("logo")("pressed") }, "Logo")),
      (M, h, props, set) => M.Marquee(h, props).children(h.button.attrs({ type: "button", "data-logo": "" }).on("click", set("logo")("pressed")).children("Logo")),
      { steps: [click("[data-logo]", 2), click('[data-variant="1"]'), click('[data-variant="2"]'), click("[data-logo]", 1), click('[data-variant="3"]'), click("[data-logo]", 5), click('[data-variant="4"]')] }
    )))
})

describe("behavior parity: Table", () => {
  const rows = (count: number) => Array.from({ length: count }, (_, i) => [`r${i}`, String(i * 10)])
  it.live("data and options change; rows can be pressed", () =>
    behaviorParity(variantsScenario(
      [
        { count: 2 },
        { count: 4, striped: true, highlightOnHover: true },
        { count: 4, striped: "even", withTableBorder: true, withColumnBorders: true, withRowBorders: false },
        { count: 1, stickyHeader: true, stickyHeaderOffset: 60, captionSide: "top", caption: "Totals" },
        { count: 0, variant: "vertical", layout: "fixed", tabularNums: true, horizontalSpacing: "xl", verticalSpacing: 4 }
      ],
      ({ count, caption, ...props }, set) =>
        m(
          MTable,
          props as any,
          caption ? m(MTable.Caption, null, caption as string) : null,
          m(MTable.Thead, null, m(MTable.Tr, null, m(MTable.Th, null, "Name"), m(MTable.Th, null, "Value"))),
          m(
            MTable.Tbody,
            null,
            ...rows(count as number).map(([name, value]) =>
              m(MTable.Tr, { key: name, "data-row": name, onClick: () => set("row")(name) }, m(MTable.Td, null, name), m(MTable.Td, null, value))
            )
          )
        ),
      (M, h, { count, caption, ...props }, set) => {
        const table = { ...props }
        return M.Table(h, table).children(
          caption ? M.TableCaption(h, { table }).children(caption) : undefined,
          M.TableThead(h, { table }).children(M.TableTr(h, { table }).children(M.TableTh(h, { table }).children("Name"), M.TableTh(h, { table }).children("Value"))),
          M.TableTbody(h, { table }).children(
            rows(count as number).map(([name, value]) =>
              M.TableTr(h, { table }).attr("data-row", name!).on("click", set("row")(name)).children(
                M.TableTd(h, { table }).children(name),
                M.TableTd(h, { table }).children(value)
              )
            )
          )
        )
      },
      { steps: [click("[data-row]", 1), click('[data-variant="1"]'), click("[data-row]", 3), click('[data-variant="2"]'), click('[data-variant="3"]'), click("[data-row]"), click('[data-variant="4"]'), click('[data-variant="0"]')] }
    )))

  it.live("data prop: rows replaced", () =>
    behaviorParity(variantsScenario(
      [
        { data: { head: ["A", "B"], body: [["1", "2"], ["3", "4"]] } },
        { data: { caption: "Cap", head: ["A"], body: [["5"]], foot: ["Total"] } },
        { data: { body: [] } }
      ],
      (props) => createElement(MTable, props as any),
      (M, h, props) => M.Table(h, props)
    )))
})
