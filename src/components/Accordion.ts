/**
 * Accordion — Mantine `Accordion` (with `Accordion.Item`, `Accordion.Control`,
 * `Accordion.Panel`, `Accordion.Chevron`) on Effect UI, built on the
 * `@effect/ui-kit` headless `Accordion` and `AccordionItem`.
 *
 * Upstream: `@mantine/core/components/Accordion`. Same DOM
 * (`root > item > [itemTitle >] control > chevron label [icon]`,
 * `item > panel > content`), classes, data attributes, ids and CSS variables,
 * so Mantine's CSS styles it unchanged. The kit owns the ARIA and the panel's
 * measured height; the caller owns the open items, single or multiple:
 *
 *   Accordion(h, {
 *     value: model.open,                         // string | null
 *     onChange: (value) => Msg.ToggledFaq({ value }),
 *     variant: "separated",
 *     view: (accordion) => [
 *       accordion.item({ value: "shipping" }, (item) => [
 *         item.control({ icon }).children("Shipping"),
 *         item.panel().children("3 to 5 days.")
 *       ])
 *     ]
 *   })
 *
 *   // multiple: true takes and gives a ReadonlyArray<string>
 *
 * `item.control(…)` returns the label (`.children(…)` lands in
 * `mantine-Accordion-label`); `item.panel(…)` returns the content element.
 * The kit needs each item's value as its child key, so values are unique.
 *
 * Declared divergences:
 * - `disabled` is an `accordion.item` option rather than a control prop: the
 *   kit disables the whole item.
 * - Mantine moves focus between controls with the arrow keys, Home and End
 *   (`loop`); the kit follows the APG accordion pattern, which dropped that,
 *   so only Tab moves between controls. `loop` isn't an option.
 * - The kit adds `data-orientation`, `data-index`, `data-open`/`data-closed`,
 *   `data-panel-open` and `data-disabled` on its parts, `hidden` on a closed
 *   panel and the `--collapsible-panel-*`/`--accordion-panel-*` properties.
 *   None is read by Mantine's CSS.
 * - The panel is a Collapse: see Collapse.ts for its height transition (an
 *   open panel keeps `height: var(--collapsible-panel-height)`,
 *   `overflow: hidden` and a height transition inline).
 * - The `chevron`/`icon` slots take views, not React nodes; `chevron: null`
 *   leaves the chevron span empty, as Mantine.
 */
import type { Component, View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Accordion as KitAccordion, AccordionItem as KitAccordionItem } from "@effect/ui-kit"
import { AccordionClasses, UnstyledButtonClasses } from "../core/classes.ts"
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
import { getRadius, type MantineRadius, rem } from "../core/units.ts"
import { collapseStyle, mergeCollapseStyle } from "./Collapse.ts"

export type AccordionVariant = "default" | "contained" | "filled" | "separated" | (string & {})

export type AccordionSelector =
  | "root"
  | "content"
  | "item"
  | "panel"
  | "icon"
  | "chevron"
  | "label"
  | "itemTitle"
  | "control"

export type AccordionValue<Multiple extends boolean> = Multiple extends true ? ReadonlyArray<string>
  : string | null

/** What an `accordion.item` needs from the Accordion around it, which the port provides. */
export type AccordionShared = Component.Shared.Of<typeof KitAccordion>

export type AccordionHeadingOrder = 2 | 3 | 4 | 5 | 6

export interface AccordionItemOptions {
  readonly value: string
  /** Disables the item's control. */
  readonly disabled?: boolean | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface AccordionControlOptions<Msg> {
  /** Replaces the accordion's chevron for this control. */
  readonly chevron?: View.Input<Msg> | undefined
  /** Shown on the side opposite the chevron. */
  readonly icon?: View.Input<Msg> | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface AccordionPanelOptions {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

export interface AccordionOptions<Msg, Multiple extends boolean = false>
  extends BoxProps, StylesApiProps<AccordionSelector>, ThemeProps
{
  /** Several items can be open at once: `value` is then an array. */
  readonly multiple?: Multiple | undefined
  /** The open item(s). The caller owns it. */
  readonly value: AccordionValue<Multiple>
  /** Maps the value the user asked for to the caller's message. */
  readonly onChange?: ((value: AccordionValue<Multiple>) => Msg | undefined) | undefined
  /** The items, drawn with `accordion.item`. */
  readonly view: (accordion: AccordionParts<Msg>) => View.Input<Msg, AccordionShared>
  /** Names this child among its parent's `Accordion`s. */
  readonly key?: string | undefined
  readonly id?: string | undefined
  readonly variant?: AccordionVariant | undefined
  /** In ms. Default 200. */
  readonly transitionDuration?: number | undefined
  readonly disableChevronRotation?: boolean | undefined
  readonly chevronPosition?: "left" | "right" | undefined
  readonly chevronSize?: number | string | undefined
  /** Size of the default chevron icon. Default 16. */
  readonly chevronIconSize?: number | string | undefined
  /** Replaces the default chevron; `null` for none. */
  readonly chevron?: View.Input<Msg> | undefined
  /** Wraps each control in an `h{order}` heading. */
  readonly order?: AccordionHeadingOrder | undefined
  readonly radius?: MantineRadius | undefined
}

const defaultProps: Partial<AccordionOptions<unknown, boolean>> = {
  multiple: false,
  disableChevronRotation: false,
  chevronPosition: "right",
  variant: "default",
  chevronSize: "auto",
  chevronIconSize: 16
}

type Resolved<Msg, Multiple extends boolean> = AccordionOptions<Msg, Multiple> & {
  readonly theme: MantineTheme
  readonly variant: AccordionVariant
  readonly chevronPosition: "left" | "right"
}

export const accordionVars = (
  _theme: MantineTheme,
  props: Pick<AccordionOptions<unknown>, "transitionDuration" | "chevronSize" | "radius">
) => ({
  root: {
    "--accordion-transition-duration": props.transitionDuration === undefined
      ? undefined
      : `${props.transitionDuration}ms`,
    "--accordion-chevron-size": props.chevronSize === undefined ? undefined : rem(props.chevronSize),
    "--accordion-radius": props.radius === undefined ? undefined : getRadius(props.radius)
  }
})

/** Mantine's `Accordion.Chevron`. */
export const AccordionChevron = <Msg>(h: Html.H<Msg>, options: { readonly size?: number | string | undefined } = {}) =>
  h.svg
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .style({ width: rem(options.size ?? 16), height: rem(options.size ?? 16), display: "block" })
    .children(
      h.path.attrs({
        d: "M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )

/** The kit item's parts, as the port uses them. */
interface KitItemParts {
  readonly open: boolean
  readonly disabled: boolean
  readonly mounted: boolean
  readonly transitionStatus: "starting" | "ending" | null
  readonly root: <B>(element: B) => B
  readonly header: <B>(element: B) => B
  readonly trigger: <B>(element: B) => B
  readonly panel: <B>(element: B) => B | undefined
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false

const makeItemParts = <Msg>(
  h: Html.H<Msg>,
  props: Resolved<Msg, boolean>,
  getStyles: GetStyles<AccordionSelector>,
  ids: { readonly control: string; readonly panel: string },
  kit: KitItemParts
) => {
  const { theme, variant, chevronPosition } = props
  const active = kit.open

  const control = (options: AccordionControlOptions<Msg> = {}) => {
    const controlStyles = getStyles("control", { variant, className: options.className, style: options.style })
    // Accordion.Control renders UnstyledButton with the control's classes.
    const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
      name: "UnstyledButton",
      classes: UnstyledButtonClasses,
      props: { theme, unstyled: props.unstyled, className: controlStyles.className }
    })("root", { focusable: true })
    const button = kit.trigger(
      applyBox(h.button, { ...controlStyles, className: unstyled.className }, {
        mod: ["accordion-control", { active, "chevron-position": chevronPosition, disabled: kit.disabled }, options.mod],
        theme
      }).attrs({ type: "button", "aria-controls": ids.panel, id: ids.control })
    ).attr("aria-controls", ids.panel)
    const chevron = options.chevron !== undefined
      ? options.chevron
      : props.chevron === null
      ? null
      : props.chevron !== undefined
      ? props.chevron
      : AccordionChevron(h, { size: props.chevronIconSize })
    const label = styled(h.span, getStyles, "label")
    return label.forward((labelNode) => {
      const content = button.children(
        styled(h.span, getStyles, "chevron", {
          mod: { rotate: !props.disableChevronRotation && active, position: chevronPosition }
        }).children(chevron),
        labelNode,
        present(options.icon) &&
          styled(h.span, getStyles, "icon", { mod: { "chevron-position": chevronPosition } }).children(options.icon)
      )
      if (props.order === undefined) return content
      const heading = h[`h${props.order}`] as typeof h.h2
      return kit.header(styled(heading, getStyles, "itemTitle")).children(content)
    })
  }

  const panel = (options: AccordionPanelOptions = {}) => {
    const panelStyles = getStyles("panel", { className: options.className, style: options.style })
    const style = collapseStyle({
      opened: active,
      mounted: kit.mounted,
      transitionStatus: kit.transitionStatus,
      transitionDuration: props.transitionDuration ?? 200
    })
    const outer = kit.panel(
      applyBox(h.div, { ...panelStyles, style: mergeCollapseStyle(style, panelStyles.style) as Record<string, string> })
        .attrs({ role: "region", id: ids.panel, "aria-labelledby": ids.control })
    )!.attrs({ "aria-hidden": active ? "false" : "true", inert: active ? undefined : "" })
    return styled(h.div, getStyles, "content").forward((content) => outer.children(content))
  }

  return { value: ids, active, disabled: kit.disabled, control, panel }
}

/** What `accordion.item`'s view gets: Mantine's `Accordion.Control` and `Accordion.Panel`. */
export type AccordionItemParts<Msg> = ReturnType<typeof makeItemParts<Msg>>

const makeParts = <Msg>(
  h: Html.H<Msg>,
  props: Resolved<Msg, boolean>,
  getStyles: GetStyles<AccordionSelector>,
  uid: string,
  isActive: (value: string) => boolean
) => {
  const item = (options: AccordionItemOptions, view: (item: AccordionItemParts<Msg>) => View.Input<Msg>) =>
    KitAccordionItem(h, {
      key: options.value,
      props: { value: options.value, ...(options.disabled === undefined ? {} : { disabled: options.disabled }) },
      view: (kitItem) => {
        const kit = kitItem as unknown as KitItemParts
        const parts = makeItemParts(h, props, getStyles, {
          control: `${uid}-control-${options.value}`,
          panel: `${uid}-panel-${options.value}`
        }, kit)
        return kit.root(
          applyBox(
            h.div,
            getStyles("item", { variant: props.variant, className: options.className, style: options.style }),
            { mod: [{ active: isActive(options.value) }, options.mod], theme: props.theme }
          )
        ).children(view(parts))
      }
    })
  return { item }
}

/** What `view` gets: `item(options, view)`, Mantine's `Accordion.Item`. */
export type AccordionParts<Msg> = ReturnType<typeof makeParts<Msg>>

export const Accordion = <Msg, Multiple extends boolean = false>(
  h: Html.H<Msg>,
  options: AccordionOptions<Msg, Multiple>
) => {
  const props = useProps(
    "Accordion",
    defaultProps as Partial<AccordionOptions<Msg, Multiple>>,
    options
  ) as Resolved<Msg, Multiple>
  const getStyles = createStyles<AccordionSelector, typeof props>({
    name: "Accordion",
    classes: AccordionClasses,
    props,
    varsResolver: accordionVars
  })
  const multiple = props.multiple === true
  const raw = props.value as string | null | ReadonlyArray<string>
  const value: ReadonlyArray<string> = Array.isArray(raw) ? raw : raw === null ? [] : [raw as string]
  const uid = props.id ?? h.id("mantine-Accordion", props.key)
  const onChange = props.onChange as ((value: string | null | ReadonlyArray<string>) => Msg | undefined) | undefined
  return KitAccordion(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { value, multiple, keepMounted: true },
    onEmit: {
      Toggled: ({ value: next }) => onChange?.(multiple ? next : next[0] ?? null)
    },
    view: (accordion) =>
      accordion.root(
        applyBox(h.div, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
          .attrs({ id: uid, "data-accordion": "true" })
      ).children(
        props.view(makeParts(h, props as Resolved<Msg, boolean>, getStyles, uid, (item) => value.includes(item)))
      )
  })
}
