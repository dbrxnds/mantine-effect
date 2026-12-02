/**
 * TableOfContents — Mantine `TableOfContents` (with `useScrollSpy` from
 * `@mantine/hooks`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/TableOfContents`. Same DOM (a root
 * `div` with one UnstyledButton control per heading), classes, data
 * attributes (`data-active`, `data-variant`) and CSS variables (`--toc-*`,
 * `--depth-offset`), so Mantine's CSS styles it unchanged.
 *
 * The scroll spy is `TableOfContentsSpy`, a headless component: its
 * `SpyOnHeadings` mount, on the root, finds the headings once the root is in
 * the page (`scrollSpyOptions.selector`), reports them, and reports the
 * active heading again on every `scroll` of the scroll host, as
 * `useScrollSpy`'s effect and listener. The Model keeps the headings and the
 * active index. Before the headings are found (and in server HTML) the
 * controls come from `initialData`, as Mantine's.
 *
 *   TableOfContents(h, {
 *     variant: "filled",
 *     color: "blue",
 *     minDepthToOffset: 2,
 *     scrollSpyOptions: { selector: "#docs :is(h2, h3)" },
 *     getControlProps: ({ data }) => ({ children: data.value, scrollIntoView: { behavior: "smooth" } })
 *   })
 *
 * Declared divergences (rule 1: no DOM handles or refs):
 * - `getDepth`/`getValue` (scroll spy options) receive a description of the
 *   heading (`tagName`, `id`, `textContent`, `attributes`) rather than the
 *   element, and the control data has no `getNode`: a control asks for its
 *   heading to be scrolled into view with `scrollIntoView` in
 *   `getControlProps`, which the mount performs on click.
 * - `scrollHost` is a CSS selector rather than an element or ref, and
 *   `reinitializeRef` is `reinitializeKey`: a new value finds the headings
 *   again (`reinitialize()`). Finding them again on a remount is what a
 *   mount does anyway, so a repeated key changes nothing.
 * - `getControlProps` returns the Effect UI form of the control's props
 *   (rule 2): `component`, `className`, `style`, `mod`, `attrs`, `children`,
 *   `onClick` (a message) and `scrollIntoView`.
 * - Two TableOfContents under one parent need a `key`.
 */
import { Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { TableOfContentsClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type Mod,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getRadius, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import { type PolymorphicComponent, unstyledButtonRoot, unstyledButtonStyles } from "./UnstyledButton.ts"

export type TableOfContentsSelector = "root" | "control"

export type TableOfContentsVariant = "filled" | "light" | "none" | (string & {})

/** A heading the scroll spy found, described: what `getDepth`/`getValue` read. */
export const TableOfContentsHeading = Schema.Struct({
  tagName: Schema.String,
  id: Schema.String,
  textContent: Schema.String,
  attributes: Schema.Record(Schema.String, Schema.String)
})
export type TableOfContentsHeading = typeof TableOfContentsHeading.Type

/** One control's data: Mantine's `InitialTableOfContentsData`. */
export interface TableOfContentsData {
  readonly depth: number
  readonly value: string
  readonly id?: string | undefined
}

export interface TableOfContentsScrollSpyOptions {
  /** The headings. Default `h1, h2, h3, h4, h5, h6`. */
  readonly selector?: string | undefined
  /** A heading's depth. Default: the digit of its tag name. */
  readonly getDepth?: ((heading: TableOfContentsHeading) => number) | undefined
  /** A heading's label. Default: its text. */
  readonly getValue?: ((heading: TableOfContentsHeading) => string) | undefined
  /** Distance from the top, in px, where a heading becomes active. Default 0. */
  readonly offset?: number | undefined
  /** A CSS selector for the scrolling element. Default: the window. */
  readonly scrollHost?: string | undefined
}

export interface TableOfContentsScrollIntoView {
  readonly behavior?: "auto" | "instant" | "smooth" | undefined
  readonly block?: "center" | "end" | "nearest" | "start" | undefined
  readonly inline?: "center" | "end" | "nearest" | "start" | undefined
}

/** What `getControlProps` may set on a control. */
export interface TableOfContentsControlProps<Msg> {
  /** The control's element: a tag name or a builder (`h.a.attr("href", "#intro")`). */
  readonly component?: PolymorphicComponent<Msg> | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
  /** DOM attributes, such as `href` or `aria-label`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  readonly children?: View.Input<Msg> | undefined
  /** Sent by a click on the control. */
  readonly onClick?: Msg | undefined
  /** Scrolls the control's heading into view on click (`getNode().scrollIntoView(…)`). */
  readonly scrollIntoView?: boolean | TableOfContentsScrollIntoView | undefined
}

export interface TableOfContentsOptions<Msg>
  extends BoxProps, StylesApiProps<TableOfContentsSelector>, ThemeProps
{
  readonly variant?: TableOfContentsVariant | undefined
  /** Active control color. Default `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly autoContrast?: boolean | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Offset of each depth level. */
  readonly depthOffset?: number | string | undefined
  /** The depth that gets no offset. Default 1. */
  readonly minDepthToOffset?: number | undefined
  readonly scrollSpyOptions?: TableOfContentsScrollSpyOptions | undefined
  /** The controls before the headings are found (and in server HTML). */
  readonly initialData?: ReadonlyArray<TableOfContentsData> | undefined
  /** Each control's props. Default: the heading's value as children. */
  readonly getControlProps?:
    | ((payload: { readonly active: boolean; readonly data: TableOfContentsData }) => TableOfContentsControlProps<Msg>)
    | undefined
  /** A new value finds the headings again (Mantine's `reinitializeRef`). */
  readonly reinitializeKey?: string | number | undefined
  /** Names this child among its parent's `TableOfContents`. */
  readonly key?: string | undefined
}

export const tableOfContentsVars = (
  theme: MantineTheme,
  props: Pick<
    TableOfContentsOptions<unknown>,
    "color" | "size" | "variant" | "autoContrast" | "depthOffset" | "radius"
  >
) => {
  const colors = theme.variantColorResolver({
    color: props.color || theme.primaryColor,
    theme,
    variant: props.variant || "filled",
    autoContrast: props.autoContrast
  })
  return {
    root: {
      "--toc-bg": props.variant !== "none" ? colors.background : undefined,
      "--toc-color": props.variant !== "none" ? colors.color : undefined,
      "--toc-size": getFontSize(props.size),
      "--toc-depth-offset": rem(props.depthOffset),
      "--toc-radius": getRadius(props.radius)
    }
  }
}

// ---------------------------------------------------------------------------
// useScrollSpy
// ---------------------------------------------------------------------------

/** Mantine's `getActiveElement`: the heading whose top is nearest `offset`. */
export const getActiveElement = (tops: ReadonlyArray<number>, offset = 0): number => {
  if (tops.length === 0) return -1
  let index = 0
  let position = tops[0]!
  tops.forEach((y, i) => {
    if (Math.abs(position - offset) < Math.abs(y - offset)) return
    index = i
    position = y
  })
  return index
}

export const TableOfContentsSpyMessage = UiSchema.TaggedEnum({
  FoundHeadings: { headings: Schema.Array(TableOfContentsHeading), active: Schema.Number },
  ScrolledHost: { active: Schema.Number }
})
export type TableOfContentsSpyMessage = typeof TableOfContentsSpyMessage.Type

const ScrollIntoViewSchema = Schema.Struct({
  behavior: Schema.optional(Schema.Literals(["auto", "instant", "smooth"])),
  block: Schema.optional(Schema.Literals(["center", "end", "nearest", "start"])),
  inline: Schema.optional(Schema.Literals(["center", "end", "nearest", "start"]))
})

const isElement = (node: unknown): node is HTMLElement =>
  typeof node === "object" && node !== null && (node as { nodeType?: unknown }).nodeType === 1

const describe = (heading: Element): TableOfContentsHeading => ({
  tagName: heading.tagName,
  id: heading.id,
  textContent: heading.textContent ?? "",
  attributes: Object.fromEntries(Array.from(heading.attributes, (attr) => [attr.name, attr.value]))
})

/**
 * `useScrollSpy` on the TableOfContents root: finds the headings when the
 * root mounts and whenever the selector, offset, scroll host or
 * `reinitialize` change; reports the active heading on each `scroll` of the
 * host; scrolls a control's heading into view on click when asked to.
 */
export const SpyOnHeadings = Mount.makeStream(
  "SpyOnHeadings",
  {
    args: {
      selector: Schema.String,
      offset: Schema.Number,
      scrollHost: Schema.NullOr(Schema.String),
      reinitialize: Schema.String,
      /** Per control, in order: how its click scrolls its heading into view, or `null`. */
      scrollIntoView: Schema.Array(Schema.NullOr(ScrollIntoViewSchema))
    }
  },
  (target: unknown, initial, changes) =>
    Stream.callback<TableOfContentsSpyMessage>((queue) =>
      Effect.gen(function*() {
        if (!isElement(target)) return
        const document = target.ownerDocument
        const view = document.defaultView
        let args = initial
        let headings: Array<{ readonly node: Element; readonly id: string; readonly index: number }> = []
        // Mantine's resolveHeadingNode: the node, or its replacement by id or position.
        const nodeOf = (heading: (typeof headings)[number]): Element => {
          if (heading.node.isConnected) return heading.node
          const byId = heading.id ? document.getElementById(heading.id) : null
          return byId ?? document.querySelectorAll(args.selector)[heading.index] ?? heading.node
        }
        const active = () =>
          getActiveElement(headings.map((heading) => nodeOf(heading).getBoundingClientRect().y), args.offset)
        const onScroll = () => Queue.offerUnsafe(queue, TableOfContentsSpyMessage.ScrolledHost({ active: active() }))
        const onClick = (event: Event) => {
          const control = event.target instanceof Object && isElement(event.target)
            ? Array.from(target.children).find((child) => child.contains(event.target as Node))
            : undefined
          if (control === undefined) return
          const index = Array.from(target.children).indexOf(control)
          const options = args.scrollIntoView[index]
          const heading = headings[index]
          if (options === null || options === undefined || heading === undefined) return
          nodeOf(heading).scrollIntoView(options as ScrollIntoViewOptions)
        }
        let host: EventTarget | null = null
        const listen = () => {
          host?.removeEventListener("scroll", onScroll)
          host = args.scrollHost === null ? view : document.querySelector(args.scrollHost) ?? view
          host?.addEventListener("scroll", onScroll)
        }
        const initialize = () => {
          const found = Array.from(document.querySelectorAll(args.selector))
          headings = found.map((node, index) => ({ node, id: node.id, index }))
          Queue.offerUnsafe(
            queue,
            TableOfContentsSpyMessage.FoundHeadings({ headings: found.map(describe), active: active() })
          )
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => target.addEventListener("click", onClick)),
          () =>
            Effect.sync(() => {
              target.removeEventListener("click", onClick)
              host?.removeEventListener("scroll", onScroll)
            })
        )
        let previous: typeof initial | undefined
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            args = next
            const restart = previous === undefined || previous.selector !== next.selector ||
              previous.offset !== next.offset || previous.scrollHost !== next.scrollHost ||
              previous.reinitialize !== next.reinitialize
            const first = previous === undefined
            previous = next
            if (!restart) return
            listen()
            // A change comes with the render that may also add or remove
            // headings: find them once the page is patched, as Mantine's
            // effect (and `reinitialize` called from one) runs after commit.
            if (first) initialize()
            else queueMicrotask(initialize)
          })).pipe(Effect.forkScoped)
      })
    )
)

export const TableOfContentsSpyModel = Schema.Struct({
  initialized: Schema.Boolean,
  active: Schema.Number,
  headings: Schema.Array(TableOfContentsHeading)
})

/** `useScrollSpy`'s state: the headings found and the active one. */
export const TableOfContentsSpy = Html.component({
  name: "TableOfContents",
  model: TableOfContentsSpyModel,
  message: TableOfContentsSpyMessage,
  restore: false
}).make({
  init: () => ({ initialized: false, active: -1, headings: [] }),
  update: {
    FoundHeadings: ($, { active, headings }) => $.evolve({ initialized: true, headings, active }),
    ScrolledHost: ($, { active }) => $.evolve({ active })
  },
  parts: (p, model) => ({
    initialized: model.initialized,
    active: model.active,
    headings: model.headings,
    root: p.part("div", (b, args: Parameters<typeof SpyOnHeadings>[0]) => b.onMount(SpyOnHeadings(args)))
  })
})

// ---------------------------------------------------------------------------
// TableOfContents
// ---------------------------------------------------------------------------

const defaultDepth = (heading: TableOfContentsHeading) => Number(heading.tagName[1])
const defaultValue = (heading: TableOfContentsHeading) => heading.textContent || ""

export const TableOfContents = <Msg>(h: Html.H<Msg>, options: TableOfContentsOptions<Msg> = {}) => {
  const props = useProps("TableOfContents", null, options)
  const { theme } = props
  const getStyles = createStyles<TableOfContentsSelector, typeof props>({
    name: "TableOfContents",
    classes: TableOfContentsClasses,
    props,
    varsResolver: tableOfContentsVars
  })
  const spyOptions = props.scrollSpyOptions ?? {}
  const getDepth = spyOptions.getDepth ?? defaultDepth
  const getValue = spyOptions.getValue ?? defaultValue
  const getControlProps = props.getControlProps ??
    (({ data }: { readonly data: TableOfContentsData }): TableOfContentsControlProps<Msg> => ({ children: data.value }))
  const idBase = h.id("mantine-TableOfContents", props.key)
  return TableOfContentsSpy(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    view: (spy) => {
      const data: ReadonlyArray<TableOfContentsData> = spy.initialized
        ? spy.headings.map((heading) => ({ depth: getDepth(heading), value: getValue(heading), id: heading.id || undefined }))
        : props.initialData ?? []
      const controlProps = data.map((entry, index) => getControlProps({ active: index === spy.active, data: entry }))
      const controls = data.map((entry, index) => {
        const own = controlProps[index]!
        const styles = getStyles("control", { className: own.className, style: own.style })
        const root = applyBox(
          unstyledButtonRoot(h, { component: own.component }),
          unstyledButtonStyles(
            { ...styles, style: { "--depth-offset": `${entry.depth - (props.minDepthToOffset || 1)}`, ...styles.style } },
            { theme }
          ),
          {
            variant: props.variant,
            mod: own.mod,
            theme,
            attrs: { "data-active": index === spy.active ? "true" : undefined, ...own.attrs }
          }
        ).key(entry.id || `${idBase}-${index}`)
        return (own.onClick === undefined ? root : root.on("click", own.onClick)).children(own.children)
      })
      const root = applyBox(h.div, getStyles("root"), {
        variant: props.variant,
        size: props.size,
        mod: props.mod,
        box: props,
        theme
      })
      // A part's mount types its requirements loosely: the element's are its own.
      return (spy.root(
        root,
        {
          selector: spyOptions.selector ?? "h1, h2, h3, h4, h5, h6",
          offset: spyOptions.offset ?? 0,
          scrollHost: spyOptions.scrollHost ?? null,
          reinitialize: String(props.reinitializeKey ?? ""),
          scrollIntoView: controlProps.map((own) =>
            own.scrollIntoView === undefined || own.scrollIntoView === false
              ? null
              : own.scrollIntoView === true
              ? {}
              : own.scrollIntoView
          )
        }
      ) as typeof root).children(controls)
    }
  })
}
