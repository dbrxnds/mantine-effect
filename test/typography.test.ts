import {
  Anchor as MAnchor,
  BackgroundImage as MBackgroundImage,
  Blockquote as MBlockquote,
  Code as MCode,
  Image as MImage,
  Kbd as MKbd,
  List as MList,
  ListItem as MListItem,
  Mark as MMark,
  Table as MTable,
  TableCaption as MTableCaption,
  TableTbody as MTableTbody,
  TableTd as MTableTd,
  TableTfoot as MTableTfoot,
  TableTh as MTableTh,
  TableThead as MTableThead,
  TableScrollContainer as MTableScrollContainer,
  TableTr as MTableTr,
  Text as MText,
  Title as MTitle,
  Typography as MTypography,
  VisuallyHidden as MVisuallyHidden
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Anchor } from "../src/components/Anchor.ts"
import { BackgroundImage } from "../src/components/BackgroundImage.ts"
import { Blockquote } from "../src/components/Blockquote.ts"
import { Code } from "../src/components/Code.ts"
import { Image, ImageFrameMessage } from "../src/components/Image.ts"
import { Kbd } from "../src/components/Kbd.ts"
import { List, ListItem } from "../src/components/List.ts"
import { Mark } from "../src/components/Mark.ts"
import {
  Table,
  TableCaption,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTfoot,
  TableTh,
  TableThead,
  TableTr
} from "../src/components/Table.ts"
import { Text } from "../src/components/Text.ts"
import { Title } from "../src/components/Title.ts"
import { Typography } from "../src/components/Typography.ts"
import { VisuallyHidden } from "../src/components/VisuallyHidden.ts"
import { expectParity, m } from "./parity.ts"

type Cases = ReadonlyArray<readonly [string, Record<string, unknown>]>

const simple = (
  name: string,
  port: (h: any, props: any) => any,
  mantine: unknown,
  cases: Cases,
  mantineQuirks?: ReadonlyArray<string>
) =>
  describe(`${name} parity`, () => {
    for (const [title, props] of cases) {
      it.effect(title, () =>
        expectParity(
          (h) => port(h, props).children("a", h.b("b")),
          m(mantine, props, "a", m("b", null, "b")),
          { mantineQuirks }
        ))
    }
  })

simple("Title", Title, MTitle, [
  ["default", {}],
  ["order", { order: 3 }],
  ["heading size", { order: 2, size: "h5" }],
  ["theme size", { order: 4, size: "xl" }],
  ["number size", { size: 40 }],
  ["css size", { size: "2.5rem", order: 6 }],
  ["lineClamp textWrap", { lineClamp: 2, textWrap: "balance" }],
  ["style props + variant", { c: "blue.5", ta: "center", variant: "v", className: "t" }],
  ["responsive style props", { fz: { base: "md", lg: 40 }, ta: { sm: "center" } }]
])

simple("Text", Text, MText, [
  ["default", {}],
  ["size", { size: "sm" }],
  ["number size", { size: 22 }],
  ["span", { span: true }],
  ["component", { component: "div" }],
  ["lineClamp", { lineClamp: 3 }],
  ["truncate", { truncate: true }],
  ["truncate start", { truncate: "start" }],
  ["truncate end", { truncate: "end" }],
  ["inline inherit", { inline: true, inherit: true }],
  ["gradient", { variant: "gradient", gradient: { from: "red", to: "blue.3", deg: 45 } }],
  ["default gradient", { variant: "gradient" }],
  ["style props", { c: "dimmed", fw: 700, fz: "lg", tt: "uppercase", mod: { x: "y" } }],
  ["styles api", { classNames: { root: "r" }, styles: { root: { color: "red" } }, unstyled: true }],
  ["textWrap", { textWrap: "pretty" }],
  ["responsive style props", { c: { base: "red", md: "blue.4" }, fw: { sm: 700 } }],
  ["vars", { vars: () => ({ root: { "--text-fz": "1px" } }) }]
])

simple("Anchor", Anchor, MAnchor, [
  ["default", { href: "/docs" }],
  ["underline", { href: "/", underline: "always", target: "_blank", rel: "noreferrer" }],
  ["underline never + size", { underline: "never", size: "xs", fw: 500 }],
  ["unstyled", { unstyled: true, className: "x" }],
  ["gradient", { variant: "gradient", gradient: { from: "pink", to: "yellow" } }]
])

simple("Code", Code, MCode, [
  ["default", {}],
  ["block", { block: true }],
  ["color", { color: "blue.1", variant: "v", p: 4 }]
])

simple("Kbd", Kbd, MKbd, [
  ["default", {}],
  ["size", { size: "lg" }],
  ["number size", { size: 20 }]
])

simple("Mark", Mark, MMark, [
  ["default", {}],
  ["theme color", { color: "cyan" }],
  ["shade", { color: "red.3" }],
  ["css color", { color: "#ff0" }],
  ["style props", { fw: 700, variant: "v" }]
])

simple("Blockquote", Blockquote, MBlockquote, [
  ["default", {}],
  ["iconSize", { iconSize: 30, mt: "xl" }],
  ["css iconSize", { iconSize: "2rem" }],
  ["textWrap", { textWrap: "balance" }]
])

// Mantine leaks `color` and `radius` onto the <blockquote> as DOM attributes (item 4).
simple("Blockquote color radius", Blockquote, MBlockquote, [
  ["theme color", { color: "red" }],
  ["shade", { color: "grape.3", radius: "xl" }],
  ["css color", { color: "#00ff00", radius: 4 }]
], ["color", "radius"])

describe("Blockquote sections parity", () => {
  it.effect("icon and cite", () =>
    expectParity(
      (h) => Blockquote(h, { icon: h.i("i"), cite: "- Someone" }).children("Quote"),
      m(MBlockquote, { icon: m("i", null, "i"), cite: "- Someone" }, "Quote")
    ))
  it.effect("cite only", () =>
    expectParity(
      (h) => Blockquote(h, { cite: h.b("c"), classNames: { cite: "cc" } }).children("Quote", h.b("x")),
      m(MBlockquote, { cite: m("b", null, "c"), classNames: { cite: "cc" } }, "Quote", m("b", null, "x"))
    ))
  it.effect("icon only", () =>
    expectParity(
      (h) => Blockquote(h, { icon: "!", styles: { icon: { color: "red" } } }).children("Quote"),
      m(MBlockquote, { icon: "!", styles: { icon: { color: "red" } } }, "Quote")
    ))
})

simple("VisuallyHidden", VisuallyHidden, MVisuallyHidden, [["default", {}], ["className", { className: "x", mt: 2 }]])
simple("Typography", Typography, MTypography, [["default", {}], ["styles", { classNames: { root: "r" }, p: "md" }]])

describe("List parity", () => {
  const cases: Cases = [
    ["default", {}],
    ["ordered", { type: "ordered" }],
    ["size spacing padding", { size: "lg", spacing: "xs", withPadding: true }],
    ["listStyleType", { listStyleType: "disc", center: true }],
    ["styles api", { classNames: { item: "i", itemLabel: "l", itemWrapper: "w" }, styles: { itemLabel: { color: "red" } } }],
    ["style props", { mt: "md", c: "red", variant: "v", size: 18 }]
  ]
  for (const [title, list] of cases) {
    it.effect(title, () =>
      expectParity(
        (h) => List(h, list as any).children(ListItem(h, { list: list as any }).children("One"), ListItem(h, { list: list as any }).children("Two")),
        m(MList, list, m(MListItem, null, "One"), m(MListItem, null, "Two"))
      ))
  }
  it.effect("list icon", () => {
    return expectParity(
      (h) => {
        const list = { icon: h.i("*"), center: true }
        return List(h, list).children(
          ListItem(h, { list }).children("One"),
          ListItem(h, { list, icon: h.i("!") }).children("Two")
        )
      },
      m(MList, { icon: m("i", null, "*"), center: true }, m(MListItem, null, "One"), m(MListItem, { icon: m("i", null, "!") }, "Two"))
    )
  })
  it.effect("item props", () =>
    expectParity(
      (h) =>
        List(h).children(
          ListItem(h, { icon: "x", className: "c", style: { color: "red" }, classNames: { itemIcon: "ic" }, mod: "m", mt: 3 }).children("One")
        ),
      m(MList, null, m(MListItem, { icon: "x", className: "c", style: { color: "red" }, classNames: { itemIcon: "ic" }, mod: "m", mt: 3 }, "One"))
    ))
})

describe("Image parity", () => {
  const cases: Cases = [
    ["src", { src: "/a.png" }],
    ["src alt radius fit", { src: "/a.png", alt: "A", radius: "md", fit: "contain", h: 200 }],
    ["number radius", { src: "/a.png", radius: 0, w: "auto" }],
    ["fallback", { fallbackSrc: "/f.png", mod: "x" }],
    ["src wins over fallback", { src: "/a.png", fallbackSrc: "/f.png" }],
    ["no src", {}]
  ]
  for (const [title, props] of cases) {
    it.effect(title, () => expectParity((h) => Image(h, props as any), m(MImage, props)))
  }
})

describe("BackgroundImage parity", () => {
  const cases: Cases = [
    ["src", { src: "/a.png" }],
    ["radius + style props", { src: "/a.png", radius: "sm", p: "md", style: { color: "red" } }],
    ["component", { src: "/a.png", component: "section", radius: 6, variant: "v" }]
  ]
  for (const [title, props] of cases) {
    it.effect(title, () =>
      expectParity((h) => BackgroundImage(h, props as any).children("x"), m(MBackgroundImage, props, "x")))
  }
})

describe("Table parity", () => {
  const tableCases: Cases = [
    ["default", {}],
    ["striped hover borders", { striped: true, highlightOnHover: true, withColumnBorders: true, withTableBorder: true }],
    ["even stripes, no row borders", { striped: "even", withRowBorders: false }],
    ["colors", { striped: true, stripedColor: "red.1", highlightOnHover: true, highlightOnHoverColor: "#eee", borderColor: "blue" }],
    ["colors without flags", { stripedColor: "red.1", highlightOnHoverColor: "#eee" }],
    ["spacing layout caption", { horizontalSpacing: "xl", verticalSpacing: "xs", layout: "fixed", captionSide: "top" }],
    ["sticky header", { stickyHeader: true, stickyHeaderOffset: 60 }],
    ["tabular nums + variant + style props", { tabularNums: true, variant: "vertical", mt: "md", className: "t" }],
    ["styles api", { classNames: { table: "tb", tr: "row", td: "cell", th: "head" }, styles: { td: { color: "red" } } }]
  ]
  for (const [title, table] of tableCases) {
    it.effect(title, () => {
      const t = table as any
      return expectParity(
        (h) =>
          Table(h, t).children(
            TableCaption(h, { table: t }).children("Caption"),
            TableThead(h, { table: t }).children(TableTr(h, { table: t }).children(TableTh(h, { table: t }).children("Name"))),
            TableTbody(h, { table: t }).children(
              TableTr(h, { table: t }).children(TableTd(h, { table: t }).children("Carbon")),
              TableTr(h, { table: t }).children(TableTd(h, { table: t }).children("Iron"))
            ),
            TableTfoot(h, { table: t }).children(TableTr(h, { table: t }).children(TableTh(h, { table: t }).children("Foot")))
          ),
        m(
          MTable,
          table,
          m(MTableCaption, null, "Caption"),
          m(MTableThead, null, m(MTableTr, null, m(MTableTh, null, "Name"))),
          m(MTableTbody, null, m(MTableTr, null, m(MTableTd, null, "Carbon")), m(MTableTr, null, m(MTableTd, null, "Iron"))),
          m(MTableTfoot, null, m(MTableTr, null, m(MTableTh, null, "Foot")))
        )
      )
    })
  }
  it.effect("part props", () =>
    expectParity(
      (h) =>
        Table(h).children(
          TableTbody(h).children(
            TableTr(h, { className: "r", mod: "x", classNames: { tr: "own" } }).children(
              TableTd(h, { style: { color: "red" }, p: 4, styles: { td: { fontWeight: "700" } } }).children("a")
            )
          )
        ),
      m(
        MTable,
        null,
        m(
          MTableTbody,
          null,
          m(MTableTr, { className: "r", mod: "x", classNames: { tr: "own" } }, m(MTableTd, { style: { color: "red" }, p: 4, styles: { td: { fontWeight: 700 } } }, "a"))
        )
      )
    ))
  it.effect("data", () => {
    const data = { caption: "Elements", head: ["Element", "Mass"], body: [["Carbon", "12.011"], ["Iron", "55.845"]], foot: ["Element", "Mass"] }
    return expectParity(
      (h) => Table(h, { data, striped: true }),
      m(MTable, { data, striped: true })
    )
  })
  it.effect("data without caption and foot", () => {
    const data = { head: ["A"], body: [["1"]] }
    return expectParity((h) => Table(h, { data }), m(MTable, { data }))
  })
})


describe("Table children and data parity", () => {
  // With children, Mantine ignores `data`.
  it.effect("children win over data", () => {
    const data = { head: ["A"], body: [["1"]] }
    return expectParity(
      (h) => Table(h, { data }).children(TableTbody(h).children(TableTr(h).children(TableTd(h).children("own")))),
      m(MTable, { data }, m(MTableTbody, null, m(MTableTr, null, m(MTableTd, null, "own"))))
    )
  })
})

describe("Table.ScrollContainer parity", () => {
  const table = (h: Html.H<never>) => Table(h).children(TableTbody(h).children(TableTr(h).children(TableTd(h).children("a"))))
  const mTable = m(MTable, null, m(MTableTbody, null, m(MTableTr, null, m(MTableTd, null, "a"))))
  const cases: Cases = [
    ["native", { type: "native", minWidth: 500 }],
    ["native with max height and box props", { type: "native", minWidth: "30rem", maxHeight: 300, mt: "md", className: "c", mod: "m" }],
    ["native styles api", { type: "native", minWidth: 400, classNames: { scrollContainer: "s", scrollContainerInner: "i" }, styles: { scrollContainerInner: { color: "red" } } }],
    ["scrollarea", { minWidth: 500 }],
    ["scrollarea with max height", { minWidth: 500, maxHeight: 200 }],
    ["scrollarea props and box props", { minWidth: 500, scrollAreaProps: { type: "always", scrollbarSize: 6, offsetScrollbars: false }, p: "xs", className: "c" }]
  ]
  for (const [title, props] of cases) {
    it.effect(title, () =>
      expectParity((h) => TableScrollContainer(h, { ...(props as any), children: table(h) }), m(MTableScrollContainer, props, mTable)))
  }
})

const HarnessMessage = UiSchema.TaggedEnum({
  FailedImage: {},
  ClickedNext: {}
})

const Harness = Html.component({
  name: "ImageHarness",
  model: Schema.Struct({ src: Schema.String, errors: Schema.Number }),
  message: HarnessMessage
}).make({
  init: () => ({ src: "/a.png", errors: 0 }),
  update: {
    FailedImage: ($) => $.evolve({ errors: (n) => n + 1 }),
    ClickedNext: ($) => $.evolve({ src: "/b.png" })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(String(model.errors)),
      h.button.attr("type", "button").on("click", HarnessMessage.ClickedNext()).children("Next"),
      Image(h, { src: model.src, fallbackSrc: "/fallback.png", alt: "Photo", radius: "md", onError: HarnessMessage.FailedImage() })
    )
})

const photo = HtmlLocator.role("img", { name: "Photo" })
const errors = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("Image fallback behaviour", (it) => {
  it.effect("swaps in the fallback once src fails, and tells the caller", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.expect(photo).toHaveAttribute("src", "/a.png")
      yield* play.expect(photo).toHaveAttribute("data-fallback", false)
      yield* play.fire(photo, "error")
      yield* play.expect(photo).toHaveAttribute("src", "/fallback.png")
      yield* play.expect(photo).toHaveAttribute("data-fallback", "true")
      yield* play.expect(errors).toHaveText("1")
    }))

  it.effect("a failing fallback still tells the caller", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.fire(photo, "error")
      yield* play.fire(photo, "error")
      yield* play.expect(photo).toHaveAttribute("src", "/fallback.png")
      yield* play.expect(errors).toHaveText("2")
    }))

  it.effect("a new src resets the error, as Mantine's effect on src", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.fire(photo, "error")
      yield* play.click(HtmlLocator.role("button", { name: "Next" }))
      yield* play.expect(photo).toHaveAttribute("src", "/b.png")
      yield* play.expect(photo).toHaveAttribute("data-fallback", false)
    }))
})

describe("ImageFrame messages", () => {
  it("are past-tense facts", () => {
    ImageFrameMessage.FailedLoadingImage({ src: "/a.png" })
    ImageFrameMessage.FailedLoadingFallback()
  })
})
