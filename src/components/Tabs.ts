/**
 * Tabs — Mantine `Tabs` (with `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`) on
 * Effect UI.
 *
 * Upstream: `@mantine/core/components/Tabs`. Same DOM
 * (`root > list > tab > [section] label [section]`, `root > panel`), classes,
 * ids, ARIA, `tabindex`, data attributes and CSS variables, so Mantine's CSS
 * styles it unchanged. The caller owns the active tab:
 *
 *   Tabs(h, {
 *     value: model.tab,
 *     onChange: (value) => Msg.SelectedTab({ value }),
 *     variant: "outline",
 *     view: (tabs) => [
 *       tabs.list({ grow: true }).children(
 *         tabs.tab({ value: "gallery", leftSection: icon }).children("Gallery"),
 *         tabs.tab({ value: "settings", disabled: true }).children("Settings")
 *       ),
 *       tabs.panel({ value: "gallery" }).children("Gallery panel"),
 *       tabs.panel({ value: "settings" }).children("Settings panel")
 *     ]
 *   })
 *
 * `tabs.tab(…)` returns the label: `.children(…)` lands in
 * `mantine-Tabs-tabLabel`. `tabs.panel(…)` returns the panel.
 *
 * Behaviour, as Mantine's:
 * - a click on a tab sends `onChange(value)` (`null` for the active tab with
 *   `allowTabDeactivation`); a disabled tab is natively `disabled`;
 * - the arrow keys (by `orientation` and `dir`), Home and End move focus
 *   between the enabled tabs, wrapping with `loop`, and with
 *   `activateTabWithKeyboard` click the tab they land on: `HandleScopedKeys`,
 *   Mantine's `createScopedKeydownHandler`, as a mount on the list;
 * - `aria-controls` points at the drawn panels once the Tabs run in the
 *   browser, as Mantine's panels register themselves in an effect (server
 *   HTML has none). That is the one piece of state, in a small headless
 *   component; two `Tabs` under one parent need a `key`.
 *
 * Declared divergences:
 * - Composition (rule 2): `Tabs.List`/`Tab`/`Panel` are parts; a tab's
 *   chained handlers land on its label, which is what `tabs.tab` returns.
 *   `dir` is an option (Mantine reads it from `DirectionProvider`).
 * - `keepMountedMode: "activity"` (the default, React's `<Activity>`) keeps
 *   an inactive panel's content in its `display: none` panel, as
 *   `"display-none"` does; React leaves it out of server HTML. (See
 *   Collapse.ts and Transition.ts.)
 */
import { Mount, Subscription, UiSchema, View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { TabsClasses, UnstyledButtonClasses } from "../core/classes.ts"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type Mod,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"

// ---------------------------------------------------------------------------
// Mantine's createScopedKeydownHandler, as a mount
// ---------------------------------------------------------------------------

export const ScopedKeysArgs = {
  siblingSelector: Schema.String,
  parentSelector: Schema.String,
  activateOnFocus: Schema.Boolean,
  loop: Schema.Boolean,
  orientation: Schema.Literals(["horizontal", "vertical"]),
  dir: Schema.Literals(["ltr", "rtl"])
}

type ScopedKeys = {
  readonly siblingSelector: string
  readonly parentSelector: string
  readonly activateOnFocus: boolean
  readonly loop: boolean
  readonly orientation: "horizontal" | "vertical"
  readonly dir: "ltr" | "rtl"
}

type Focusable = HTMLElement & { readonly disabled?: boolean }

const getPreviousIndex = (current: number, elements: ReadonlyArray<Focusable>, loop: boolean): number => {
  for (let i = current - 1; i >= 0; i -= 1) if (!elements[i]!.disabled) return i
  if (loop) for (let i = elements.length - 1; i > -1; i -= 1) if (!elements[i]!.disabled) return i
  return current
}

const getNextIndex = (current: number, elements: ReadonlyArray<Focusable>, loop: boolean): number => {
  for (let i = current + 1; i < elements.length; i += 1) if (!elements[i]!.disabled) return i
  if (loop) for (let i = 0; i < elements.length; i += 1) if (!elements[i]!.disabled) return i
  return current
}

/** Mantine's `findElementAncestor`: the nearest ancestor (not the element) matching `selector`. */
const findElementAncestor = (element: Element, selector: string): Element | null => {
  let current: Element | null = element
  while ((current = current.parentElement) && !current.matches(selector));
  return current
}

/**
 * Mantine's `createScopedKeydownHandler` for the control `control` (the
 * handler's `currentTarget`).
 */
export const handleScopedKeydown = (event: KeyboardEvent, control: Element, options: ScopedKeys): void => {
  const parent = findElementAncestor(control, options.parentSelector)
  const elements = Array.from(parent?.querySelectorAll<Focusable>(options.siblingSelector) ?? []).filter((node) =>
    findElementAncestor(control, options.parentSelector) === findElementAncestor(node, options.parentSelector)
  )
  const current = elements.findIndex((element) => element === control)
  const nextIndexRaw = getNextIndex(current, elements, options.loop)
  const previousIndexRaw = getPreviousIndex(current, elements, options.loop)
  const nextIndex = options.dir === "rtl" ? previousIndexRaw : nextIndexRaw
  const previousIndex = options.dir === "rtl" ? nextIndexRaw : previousIndexRaw
  const go = (index: number) => {
    event.stopPropagation()
    event.preventDefault()
    elements[index]?.focus()
    if (options.activateOnFocus) elements[index]?.click()
  }
  switch (event.key) {
    case "ArrowRight":
      if (options.orientation === "horizontal") go(nextIndex)
      break
    case "ArrowLeft":
      if (options.orientation === "horizontal") go(previousIndex)
      break
    case "ArrowUp":
      if (options.orientation === "vertical") go(previousIndexRaw)
      break
    case "ArrowDown":
      if (options.orientation === "vertical") go(nextIndexRaw)
      break
    case "Home":
    case "End": {
      event.stopPropagation()
      event.preventDefault()
      const element = event.key === "Home"
        ? elements[getNextIndex(-1, elements, false)]
        : elements[getPreviousIndex(elements.length, elements, false)]
      element?.focus()
      if (options.activateOnFocus && element?.getAttribute("aria-selected") !== "true") element?.click()
      break
    }
  }
}

const isElement = (node: unknown): node is HTMLElement =>
  typeof node === "object" && node !== null && (node as { nodeType?: unknown }).nodeType === 1

/**
 * Mantine's scoped keydown handler, on the element that holds the controls
 * (`parentSelector` matches it): a `keydown` on one of its own controls
 * (`siblingSelector`, not a nested scope's) moves focus as Mantine's handler
 * on that control would. Sends nothing.
 */
export const HandleScopedKeys = Mount.makeStream(
  "HandleScopedKeys",
  { args: ScopedKeysArgs },
  (target: unknown, initial, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function*() {
        if (!isElement(target)) return
        const node = target
        let args: ScopedKeys = initial
        const onKeyDown = (event: KeyboardEvent) => {
          const control = isElement(event.target) ? event.target.closest(args.siblingSelector) : null
          if (control === null || !node.contains(control)) return
          if (findElementAncestor(control, args.parentSelector) !== node) return
          handleScopedKeydown(event, control, args)
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => node.addEventListener("keydown", onKeyDown)),
          () => Effect.sync(() => node.removeEventListener("keydown", onKeyDown))
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (args = next))).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

export type TabsVariant = "default" | "outline" | "pills" | (string & {})

export type TabsSelector = "root" | "list" | "panel" | "tab" | "tabLabel" | "tabSection"

export interface TabsEntry {
  readonly value: string
  readonly disabled?: boolean | undefined
}

export interface TabsListOptions {
  /** Tabs take all the list's width. */
  readonly grow?: boolean | undefined
  /** `justify-content` of the list. */
  readonly justify?: string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface TabsTabOptions<Msg> {
  readonly value: string
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  /** This tab's `--tabs-color`. */
  readonly color?: string | undefined
  readonly disabled?: boolean | undefined
  /** Overrides the roving `tabindex`. */
  readonly tabIndex?: number | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface TabsPanelOptions {
  readonly value: string
  /** Keeps this panel's content drawn while it's inactive. */
  readonly keepMounted?: boolean | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface TabsOptions<Msg> extends BoxProps, StylesApiProps<TabsSelector>, ThemeProps {
  /** The active tab, or `null`. The caller owns it. */
  readonly value: string | null
  /** Maps the tab the user activated to the caller's message. */
  readonly onChange?: ((value: string | null) => NoInfer<Msg> | undefined) | undefined
  /** Tabs disabled by default (a tab's own `disabled` wins). */
  readonly tabs?: ReadonlyArray<TabsEntry> | undefined
  /** The tabs, list and panels, drawn with the parts. */
  readonly view: (tabs: TabsParts<Msg>) => View.Input<Msg>
  /** Names this child among its parent's `Tabs`. */
  readonly key?: string | undefined
  readonly id?: string | undefined
  readonly variant?: TabsVariant | undefined
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Where the list sits in a vertical layout. */
  readonly placement?: "left" | "right" | undefined
  readonly inverted?: boolean | undefined
  /** Keeps inactive panels' content drawn (hidden). Default `true`. */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  /** The arrow keys wrap. Default `true`. */
  readonly loop?: boolean | undefined
  /** Moving focus with the arrow keys activates the tab. Default `true`. */
  readonly activateTabWithKeyboard?: boolean | undefined
  /** Clicking the active tab deactivates it. */
  readonly allowTabDeactivation?: boolean | undefined
  readonly autoContrast?: boolean | undefined
  /** Text direction for the arrow keys (Mantine's `DirectionProvider`). Default `ltr`. */
  readonly dir?: "ltr" | "rtl" | undefined
}

const defaultProps: Partial<TabsOptions<unknown>> = {
  keepMounted: true,
  keepMountedMode: "activity",
  orientation: "horizontal",
  loop: true,
  activateTabWithKeyboard: true,
  variant: "default",
  placement: "left"
}

type Resolved<Msg> = TabsOptions<Msg> & {
  readonly theme: MantineTheme
  readonly orientation: "horizontal" | "vertical"
  readonly variant: TabsVariant
  readonly placement: "left" | "right"
}

export const tabsVars = (theme: MantineTheme, props: Pick<TabsOptions<unknown>, "radius" | "color" | "autoContrast">) => ({
  root: {
    "--tabs-radius": getRadius(props.radius),
    "--tabs-color": getThemeColor(props.color, theme),
    "--tabs-text-color": getAutoContrastValue(props.autoContrast, theme)
      ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
      : undefined
  }
})

export const TabsStateMessage = UiSchema.TaggedEnum({ StartedInBrowser: {} })

/**
 * The Tabs' only state: whether they run in the browser yet, when Mantine's
 * panels have registered themselves (`aria-controls`).
 */
export const TabsState = Html.component({
  name: "Tabs",
  model: Schema.Struct({ mounted: Schema.Boolean }),
  message: TabsStateMessage,
  restore: false
}).make({
  init: () => ({ mounted: false }),
  update: { StartedInBrowser: ($) => $.model.mounted ? $.model : $.evolve({ mounted: true }) },
  subscriptions: () => [
    Subscription.make("mounted", true, () => Stream.make(TabsStateMessage.StartedInBrowser()))
  ],
  parts: (_p, model) => ({ mounted: model.mounted })
})

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

const makeParts = <Msg>(
  h: Html.H<Msg>,
  props: Resolved<Msg>,
  getStyles: GetStyles<TabsSelector>,
  uid: string,
  drawnPanels: Set<string>
) => {
  const { theme, orientation, placement, inverted, variant } = props
  const vertical = orientation === "vertical"
  const entries = new Map((props.tabs ?? []).map((tab) => [tab.value, tab]))
  const tabId = (value: string) => `${uid}-tab-${value}`
  const panelId = (value: string) => `${uid}-panel-${value}`

  const list = (options: TabsListOptions = {}) =>
    applyBox(
      h.div,
      getStyles("list", {
        variant,
        className: options.className,
        style: { ...options.style, "--tabs-justify": options.justify } as Html.Style
      }),
      {
        variant,
        mod: [{ grow: options.grow, orientation, placement: vertical && placement, inverted }, options.mod],
        theme,
        attrs: { role: "tablist", "aria-orientation": orientation }
      }
    ).onMount(HandleScopedKeys({
      siblingSelector: "[role=\"tab\"]",
      parentSelector: "[role=\"tablist\"]",
      activateOnFocus: props.activateTabWithKeyboard !== false,
      loop: props.loop !== false,
      orientation,
      dir: props.dir ?? "ltr"
    }))

  const tab = (options: TabsTabOptions<Msg>) => {
    const { value } = options
    const active = value === props.value
    const disabled = (options.disabled ?? entries.get(value)?.disabled) === true
    const tabStyles = getStyles("tab", {
      variant,
      className: options.className,
      style: {
        ...options.style,
        "--tabs-color": options.color ? getThemeColor(options.color, theme) : undefined
      } as Html.Style
    })
    // Tabs.Tab renders UnstyledButton with the tab's classes.
    const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
      name: "UnstyledButton",
      classes: UnstyledButtonClasses,
      props: { theme, unstyled: props.unstyled, className: tabStyles.className }
    })("root", { focusable: true })
    const tabIndex = options.tabIndex !== undefined ? options.tabIndex : active || props.value === null ? 0 : -1
    let button = applyBox(h.button, { ...tabStyles, className: unstyled.className }, {
      variant,
      mod: [{ active, disabled, orientation, inverted, placement: vertical && placement }, options.mod],
      theme,
      attrs: {
        type: "button",
        role: "tab",
        id: tabId(value),
        "aria-selected": active ? "true" : "false",
        tabindex: String(tabIndex)
      }
    }).disabled(disabled)
    const message = props.onChange?.(props.allowTabDeactivation === true && active ? null : value)
    if (message !== undefined) button = button.on("click", message)
    const label = styled(h.span, getStyles, "tabLabel")
    return label.forward((labelNode) =>
      button.children(
        present(options.leftSection) &&
          styled(h.span, getStyles, "tabSection", { attrs: { "data-position": "left" } }).children(options.leftSection),
        labelNode.content !== undefined && labelNode.content.length > 0 && labelNode,
        present(options.rightSection) &&
          styled(h.span, getStyles, "tabSection", { attrs: { "data-position": "right" } }).children(options.rightSection)
      )
    )
  }

  const panel = (options: TabsPanelOptions) => {
    const { value } = options
    drawnPanels.add(value)
    const active = value === props.value
    const keep = props.keepMounted === true || options.keepMounted === true
    const outer = applyBox(
      h.div,
      getStyles("panel", {
        className: options.className,
        style: { ...options.style, ...(active ? {} : { display: "none" }) } as Html.Style
      }),
      {
        mod: [{ orientation }, options.mod],
        theme,
        attrs: { role: "tabpanel", id: panelId(value), "aria-labelledby": tabId(value) }
      }
    )
    // Mantine draws an inactive panel without its content unless kept mounted.
    return active || keep ? outer : outer.forward(() => outer)
  }

  return { value: props.value, orientation, list, tab, panel }
}

/** What `view` gets: Mantine's `Tabs.List`, `Tabs.Tab` and `Tabs.Panel`. */
export type TabsParts<Msg> = ReturnType<typeof makeParts<Msg>>

/** Adds `aria-controls` to each tab whose panel is drawn, as Mantine's registered panels do. */
const linkPanels = <N>(node: N, controls: ReadonlyMap<string, string>): N => {
  const link = (current: any): any => {
    if (current === null || typeof current !== "object" || current._tag !== "Element") return current
    const id = current.attrs?.id
    const panel = id === undefined ? undefined : controls.get(id)
    const children = current.children.map(link)
    const changed = children.some((child: unknown, i: number) => child !== current.children[i])
    if (panel === undefined && !changed) return current
    return {
      ...current,
      ...(panel === undefined ? {} : { attrs: { ...current.attrs, "aria-controls": panel } }),
      children
    }
  }
  return link(node)
}

export const Tabs = <Msg>(h: Html.H<Msg>, options: TabsOptions<Msg>) => {
  const props = useProps("Tabs", defaultProps as Partial<TabsOptions<Msg>>, options) as Resolved<Msg>
  const getStyles = createStyles<TabsSelector, typeof props>({
    name: "Tabs",
    classes: TabsClasses,
    props,
    varsResolver: tabsVars
  })
  const { orientation, placement, inverted, variant, theme } = props
  const uid = props.id ?? h.id("mantine-Tabs", props.key)
  return TabsState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    view: (state) => {
      const drawnPanels = new Set<string>()
      const root = applyBox(h.div, getStyles("root"), {
        variant,
        mod: [{
          orientation,
          inverted: orientation === "horizontal" && inverted,
          placement: orientation === "vertical" && placement
        }, props.mod],
        box: props,
        theme,
        attrs: { id: uid }
      })
      const linked = state.mounted
        ? root.forward((node) =>
          linkPanels(
            View.build(node, []),
            new Map([...drawnPanels].map((value) => [`${uid}-tab-${value}`, `${uid}-panel-${value}`]))
          )
        )
        : root
      return linked.children(props.view(makeParts(h, props, getStyles, uid, drawnPanels)))
    }
  })
}
