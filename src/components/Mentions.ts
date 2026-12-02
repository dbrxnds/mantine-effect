/**
 * Mentions — Mantine `Mentions` (and `Mentions.Mention`) on Effect UI: a
 * textarea (or, `singleLine`, an input) whose markup value holds mentions,
 * drawn over by a highlighter, with a suggestions dropdown built on
 * Mantine's `Combobox` (from `Combobox.ts`, on the `@effect/ui-kit`
 * headless `Combobox`) or inline ghost text.
 *
 * Upstream: `@mantine/core/components/Mentions`. Same DOM (`InputBase` with a
 * `div` input holding `control > highlighter + field + [inlineSuggestion] +
 * caretAnchor`, then the hidden input with `name`, then the dropdown of
 * suggestions inside `ScrollArea.Autosize`), classes, data attributes
 * (`data-trigger`, `data-mention-selection`, `data-single-line`,
 * `data-interactive`, `data-no-overflow`) and CSS variables
 * (`--mentions-min-rows`, `--mentions-max-rows`). Mantine's pure helpers are
 * exported: `getMentions`, `createMarkupSerializer`, `makeTriggerRegex`,
 * `walkMentions`, `applyChangeToValue`, `mapPlainTextIndex`, `detectQuery`,
 * `buildHighlightSegments`, `insertMention`…
 *
 * The caller owns the markup value and hears every change with Mantine's
 * payload; each `Mention` source is an entry of `sources`:
 *
 *   Mentions(h, {
 *     label: "Comment",
 *     value: model.comment,
 *     onChange: (change) => Msg.UpdatedComment({ comment: change.value }),
 *     sources: [
 *       Mention({ trigger: "@", data: users, onAdd: (user) => Msg.MentionedUser({ id: user.id }) }),
 *       Mention({ trigger: "#", data: (query) => searchTags(query), debounceMs: 200 })
 *     ]
 *   })
 *
 * `Mentions` keeps what the caller never stores in a headless component
 * (`MentionsState`): the caret and selection, the active query, the
 * highlighted suggestion, the inline suggestion dismissed with Escape, the
 * undo history, an async source's results, and the caret's measured
 * position. A mount on the field restores the caret after an edit,
 * measures it for the dropdown, keeps the overlays scrolled with the field,
 * and handles copy, cut and paste of mentions.
 *
 * Declared divergences:
 * - State ownership: the value is controlled (`value` + `onChange`), no
 *   `defaultValue` or `ref`. `onChange` and `onSelectionChange` get
 *   Mantine's payloads without React's `nativeEvent`; `onAdd` and the
 *   callbacks map to the caller's messages.
 * - Composition: Mantine's `<Mentions.Mention>` children are the `sources`
 *   list (`Mention(...)` builds one); render functions (`renderMention`,
 *   `renderSuggestion`, `renderEmpty`, `renderError`) return view input.
 *   The field, the hidden input and the dropdown are wrapped in the
 *   Combobox's `display: contents` `<div>` (a headless closure returns one
 *   node).
 * - Popups use the top layer: see `Combobox.ts`. The kit owns the
 *   dropdown's list and option ids, so the field has no
 *   `aria-controls`/`aria-activedescendant` pointing into them; the caret
 *   anchor is the kit's input group (`role="group"`).
 */
import { Command, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Clock, Effect, Queue, Schema, Stream } from "effect"
import { MentionsClasses } from "../core/classes.ts"
import { type BoxProps, createStyles, type StylesApiProps, type ThemeProps, useProps } from "../core/styles.ts"
import {
  Combobox,
  ComboboxDropdown,
  type ComboboxDropdownProps,
  ComboboxDropdownTarget,
  ComboboxEmpty,
  ComboboxOption,
  ComboboxOptions,
  type ComboboxSelector
} from "./Combobox.ts"
import {
  type InputBaseSelector,
  type InputFrameProps,
  type InputSize,
  type InputVariant,
  type InputWrapperProps,
  present,
  renderInputFrame,
  resolveInputWrapper
} from "./Input.ts"
import { ScrollAreaAutosize } from "./ScrollArea.ts"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A suggestion of a `Mention` source. */
export interface MentionItem {
  readonly id: string
  /** Shown to the user; `id` when left out. */
  readonly display?: string | undefined
  readonly [key: string]: unknown
}

export type MentionDisplayTransform = (id: string, display: string) => string

/** Mantine's `MentionSerializer`: how a mention is stored in the value. */
export interface MentionSerializer {
  readonly id: string
  readonly insert: (input: { readonly id: string | number; readonly display: string }) => string
  readonly findAll: (value: string) => ReadonlyArray<{
    readonly markup: string
    readonly index: number
    readonly id: string
    readonly display?: string | null | undefined
  }>
}

export interface MentionSearchContext {
  readonly signal: AbortSignal
}

export type MentionResult = ReadonlyArray<MentionItem> | { readonly items: ReadonlyArray<MentionItem> }

export type MentionDataFn = (query: string, ctx: MentionSearchContext) => MentionResult | Promise<MentionResult>

export interface MentionOccurrence {
  readonly id: string
  readonly display: string
  readonly index: number
  readonly plainTextIndex: number
  readonly trigger: string
}

export type MentionsChangeReasonType =
  | "input"
  | "paste"
  | "cut"
  | "mention-add"
  | "mention-remove"
  | "insert-text"
  | "undo"
  | "redo"

/** What `onChange` gets: Mantine's `MentionsChangePayload`. */
export interface MentionsChangePayload {
  readonly value: string
  readonly plainTextValue: string
  readonly idValue: string
  readonly mentions: ReadonlyArray<MentionOccurrence>
  readonly mentionId?: string | undefined
  readonly previousValue: string
  readonly reason: { readonly type: MentionsChangeReasonType }
}

export type MentionSelectionState = "inside" | "boundary" | "partial" | "full"

export interface MentionsRenderMentionInput {
  readonly id: string
  readonly display: string
  readonly trigger: string
  readonly selectionState: MentionSelectionState | null
}

export interface MentionRenderSuggestionInput {
  readonly item: MentionItem
  readonly query: string
  readonly highlighted: boolean
  readonly index: number
}

export type MentionsFilter = (input: { readonly query: string; readonly items: ReadonlyArray<MentionItem> }) => ReadonlyArray<MentionItem>

/** What `getMentions` takes per source. */
export interface MentionSourceConfig {
  readonly trigger?: string | RegExp | undefined
  readonly markup?: string | MentionSerializer | undefined
  readonly displayTransform?: MentionDisplayTransform | undefined
  readonly withTrigger?: boolean | undefined
}

/** Mantine's `Mentions.Mention` props: one source of mentions. */
export interface MentionOptions<Msg> extends MentionSourceConfig {
  /** Suggestions, or a sync/async function of the query. */
  readonly data?: ReadonlyArray<MentionItem> | MentionDataFn | undefined
  readonly renderSuggestion?: ((input: MentionRenderSuggestionInput) => View.Input<Msg>) | undefined
  readonly renderEmpty?: ((query: string) => View.Input<Msg>) | undefined
  readonly renderError?: ((query: string, error: unknown) => View.Input<Msg>) | undefined
  /** A suggestion of this source was inserted; positions are plain-text indices of the replaced trigger and query. */
  readonly onAdd?:
    | ((item: { readonly id: string; readonly display: string; readonly startPos: number; readonly endPos: number }) => NoInfer<Msg> | undefined)
    | undefined
  readonly appendSpaceOnAdd?: boolean | undefined
  readonly debounceMs?: number | undefined
  readonly maxSuggestions?: number | undefined
  readonly allowSpaceInQuery?: boolean | undefined
  readonly ignoreAccents?: boolean | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

/** Mantine's `Mentions.Mention`: declares one source for `sources`. */
export const Mention = <Msg>(options: MentionOptions<Msg> = {}): MentionOptions<Msg> => options

// ---------------------------------------------------------------------------
// Pure helpers (Mantine's utils)
// ---------------------------------------------------------------------------

/** Mantine's `escapeRegex`. */
export const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Mantine's `normalizeNewlines`: `\r\n` to `\n`, and newlines to spaces with `singleLine`. */
export const normalizeNewlines = (value: string, singleLine = false): string => {
  const normalized = value.replace(/\r\n?/g, "\n")
  return singleLine ? normalized.replace(/\n/g, " ") : normalized
}

export const DEFAULT_MENTION_MARKUP = "@[__display__](__id__)"
const DISPLAY_PLACEHOLDER = "__display__"
const ID_PLACEHOLDER = "__id__"
const PLACEHOLDERS_REGEX = /__id__|__display__/g

const compileMarkup = (markup: string) => {
  const displayIndex = markup.indexOf(DISPLAY_PLACEHOLDER)
  const idIndex = markup.indexOf(ID_PLACEHOLDER)
  const source = escapeRegex(markup).replace(DISPLAY_PLACEHOLDER, "([^\\n]+?)").replace(ID_PLACEHOLDER, "([^\\n]+?)")
  const hasDisplay = displayIndex !== -1
  const hasId = idIndex !== -1
  let displayGroup = -1
  let idGroup = -1
  if (hasDisplay && hasId) {
    if (displayIndex < idIndex) {
      displayGroup = 1
      idGroup = 2
    } else {
      idGroup = 1
      displayGroup = 2
    }
  } else if (hasDisplay) displayGroup = 1
  else if (hasId) idGroup = 1
  return { source, displayGroup, idGroup }
}

/** Mantine's `createMarkupSerializer`: a serializer from a template such as `@[__display__](__id__)`. */
export const createMarkupSerializer = (template: string): MentionSerializer => {
  const { source, displayGroup, idGroup } = compileMarkup(template)
  return {
    id: template,
    insert: ({ id, display }) => {
      const replaced = new Set<string>()
      return template.replace(PLACEHOLDERS_REGEX, (placeholder) => {
        if (replaced.has(placeholder)) return placeholder
        replaced.add(placeholder)
        return placeholder === ID_PLACEHOLDER ? String(id) : display
      })
    },
    findAll: (value) => {
      const regex = new RegExp(source, "g")
      const result: Array<{ markup: string; index: number; id: string; display: string }> = []
      for (const match of value.matchAll(regex)) {
        const id = idGroup !== -1 ? match[idGroup]! : displayGroup !== -1 ? match[displayGroup]! : ""
        const display = displayGroup !== -1 ? match[displayGroup]! : id
        result.push({ markup: match[0], index: match.index ?? 0, id, display })
      }
      return result
    }
  }
}

const countCaptureGroups = (regex: RegExp): number => new RegExp(`${regex.source}|`).exec("")!.length - 1

const withoutStatefulFlags = (regex: RegExp): RegExp => {
  const flags = regex.flags.replace(/[gy]/g, "")
  return flags === regex.flags ? regex : new RegExp(regex.source, flags)
}

/**
 * Mantine's `makeTriggerRegex`: an anchored regex for the query before the
 * caret, with the full match (trigger + query) and the query as groups.
 */
export const makeTriggerRegex = (
  trigger: string | RegExp = "@",
  options: { readonly allowSpaceInQuery?: boolean | undefined } = {}
): RegExp => {
  const { allowSpaceInQuery } = options
  if (trigger instanceof RegExp) {
    if (countCaptureGroups(trigger) >= 2) return withoutStatefulFlags(trigger)
    const notTrigger = `(?!${trigger.source})`
    const queryPattern = allowSpaceInQuery ? `(?:${notTrigger}[^\\n])*` : `(?:${notTrigger}\\S)*`
    return new RegExp(
      `(?:^|\\s)(?<mentionsFull>(?:${trigger.source})(?<mentionsQuery>${queryPattern}))$`,
      withoutStatefulFlags(trigger).flags
    )
  }
  const escapedTrigger = escapeRegex(trigger)
  const queryPattern = allowSpaceInQuery ? `[^\\n${escapedTrigger}]*` : `[^\\s${escapedTrigger}]*`
  return new RegExp(`(?:^|\\s)(?<mentionsFull>${escapedTrigger}(?<mentionsQuery>${queryPattern}))$`)
}

/** A source as the helpers use it: Mantine's `MentionConfig`. */
export interface MentionConfig {
  readonly trigger: string | RegExp
  readonly serializer: MentionSerializer
  readonly displayTransform: MentionDisplayTransform
  readonly withTrigger: boolean
}

const defaultDisplayTransform: MentionDisplayTransform = (_id, display) => display

const getDefaultMarkup = (trigger: string | RegExp): string =>
  typeof trigger === "string" ? `${trigger}[__display__](__id__)` : DEFAULT_MENTION_MARKUP

/** Mantine's `toMentionConfig`. */
export const toMentionConfig = (input: MentionSourceConfig): MentionConfig => {
  const trigger = input.trigger ?? "@"
  return {
    trigger,
    serializer: input.markup && typeof input.markup !== "string"
      ? input.markup
      : createMarkupSerializer(input.markup ?? getDefaultMarkup(trigger)),
    displayTransform: input.displayTransform ?? defaultDisplayTransform,
    withTrigger: input.withTrigger ?? false
  }
}

/** A mention in the value: where it is in the markup and in the plain text. */
export interface MentionSpan {
  readonly markupStart: number
  readonly markupEnd: number
  readonly sourceIndex: number
  readonly id: string
  readonly display: string
  readonly trigger: string
  readonly plainStart: number
  readonly plainEnd: number
  readonly rendered: string
}

/** A value walked: its markup, the text the user sees, and the mentions. */
export interface MentionsWalk {
  readonly value: string
  readonly plainText: string
  readonly spans: ReadonlyArray<MentionSpan>
}

const getTriggerText = (config: MentionConfig): string => typeof config.trigger === "string" ? config.trigger : ""

/** Mantine's `getMentionPlainText`: the visible text of a mention. */
export const getMentionPlainText = (config: MentionConfig, id: string, display: string): string =>
  (config.withTrigger ? getTriggerText(config) : "") + config.displayTransform(id, display)

const findAllMentions = (value: string, configs: ReadonlyArray<MentionConfig>) => {
  const all: Array<{ configIndex: number; markup: string; index: number; id: string; display: string }> = []
  configs.forEach((config, configIndex) => {
    for (const match of config.serializer.findAll(value)) {
      if (match.markup.length === 0) continue
      all.push({
        configIndex,
        markup: match.markup,
        index: match.index,
        id: String(match.id),
        display: match.display == null ? String(match.id) : String(match.display)
      })
    }
  })
  all.sort((a, b) => a.index - b.index)
  const result: typeof all = []
  let cursor = 0
  for (const mention of all) {
    if (mention.index >= cursor) {
      result.push(mention)
      cursor = mention.index + mention.markup.length
    }
  }
  return result
}

/** Mantine's `walkMentions`. */
export const walkMentions = (value: string, configs: ReadonlyArray<MentionConfig>): MentionsWalk => {
  const spans: Array<MentionSpan> = []
  let plainText = ""
  let markupCursor = 0
  for (const mention of findAllMentions(value, configs)) {
    const config = configs[mention.configIndex]!
    plainText += value.slice(markupCursor, mention.index)
    const rendered = getMentionPlainText(config, mention.id, mention.display)
    const markupEnd = mention.index + mention.markup.length
    spans.push({
      markupStart: mention.index,
      markupEnd,
      sourceIndex: mention.configIndex,
      id: mention.id,
      display: mention.display,
      trigger: getTriggerText(config),
      plainStart: plainText.length,
      plainEnd: plainText.length + rendered.length,
      rendered
    })
    plainText += rendered
    markupCursor = markupEnd
  }
  plainText += value.slice(markupCursor)
  return { value, plainText, spans }
}

const toMentionOccurrence = (span: MentionSpan): MentionOccurrence => ({
  id: span.id,
  display: span.display,
  index: span.markupStart,
  plainTextIndex: span.plainStart,
  trigger: span.trigger
})

/** Mantine's `findMentionOccurrences`. */
export const findMentionOccurrences = (value: string, configs: ReadonlyArray<MentionConfig>): ReadonlyArray<MentionOccurrence> =>
  walkMentions(value, configs).spans.map(toMentionOccurrence)

/** Mantine's `getMentions`: the mentions of a markup value (one `@[__display__](__id__)` source by default). */
export const getMentions = (value: string, config: ReadonlyArray<MentionSourceConfig> = [{}]): ReadonlyArray<MentionOccurrence> =>
  findMentionOccurrences(value, config.map(toMentionConfig))

/** Mantine's `getPlainText`. */
export const getPlainText = (value: string, configs: ReadonlyArray<MentionConfig>): string => walkMentions(value, configs).plainText

/** Mantine's `getIdText`: the plain text with each mention's id in place of its display. */
export const getIdText = ({ value, spans }: MentionsWalk, configs: ReadonlyArray<MentionConfig>): string => {
  let result = ""
  let markupCursor = 0
  for (const span of spans) {
    result += value.slice(markupCursor, span.markupStart)
    result += (configs[span.sourceIndex]?.withTrigger ? span.trigger : "") + span.id
    markupCursor = span.markupEnd
  }
  return result + value.slice(markupCursor)
}

/** Mantine's `mapPlainTextIndex`: a plain-text index in the markup; inside a mention, its start or end. */
export const mapPlainTextIndex = (walk: MentionsWalk, plainTextIndex: number, direction: "START" | "END" = "START"): number => {
  let markupCursor = 0
  let plainCursor = 0
  for (const span of walk.spans) {
    if (plainTextIndex <= span.plainStart) return markupCursor + (plainTextIndex - plainCursor)
    if (plainTextIndex < span.plainEnd) return direction === "START" ? span.markupStart : span.markupEnd
    markupCursor = span.markupEnd
    plainCursor = span.plainEnd
  }
  return markupCursor + (plainTextIndex - plainCursor)
}

/** Mantine's `mapMarkupIndex`: a markup index in the plain text. */
export const mapMarkupIndex = (walk: MentionsWalk, markupIndex: number): number => {
  let markupCursor = 0
  let plainCursor = 0
  for (const span of walk.spans) {
    if (markupIndex <= span.markupStart) return plainCursor + (markupIndex - markupCursor)
    if (markupIndex < span.markupEnd) return span.plainStart
    markupCursor = span.markupEnd
    plainCursor = span.plainEnd
  }
  return plainCursor + (markupIndex - markupCursor)
}

/** Mantine's `getMarkupRange`. */
export const getMarkupRange = (walk: MentionsWalk, start: number, end: number) => ({
  markupStart: mapPlainTextIndex(walk, start, "START"),
  markupEnd: mapPlainTextIndex(walk, end, "END")
})

const spliceString = (str: string, start: number, end: number, insert: string) => str.slice(0, start) + insert + str.slice(end)

interface Splice {
  readonly start: number
  readonly end: number
  readonly insert: string
}

const getSelectionSplice = (
  oldPlainText: string,
  plainText: string,
  selection: { readonly selectionStartBefore: number; readonly selectionEndBefore: number; readonly selectionEndAfter: number }
): Splice => {
  const { selectionEndAfter, selectionEndBefore } = selection
  let { selectionStartBefore } = selection
  if (
    selectionStartBefore === selectionEndBefore && selectionEndBefore === selectionEndAfter &&
    oldPlainText.length === plainText.length
  ) selectionStartBefore -= 1
  const insert = plainText.slice(selectionStartBefore, selectionEndAfter)
  const start = Math.min(selectionStartBefore, selectionEndAfter)
  let end = selectionEndBefore
  if (selectionStartBefore === selectionEndAfter) {
    end = Math.max(selectionEndBefore, selectionStartBefore + (oldPlainText.length - plainText.length))
  }
  return { start, end, insert }
}

const getDiffSplice = (oldPlainText: string, plainText: string): Splice => {
  let start = 0
  const minLength = Math.min(oldPlainText.length, plainText.length)
  while (start < minLength && oldPlainText[start] === plainText[start]) start += 1
  let oldEnd = oldPlainText.length
  let newEnd = plainText.length
  while (oldEnd > start && newEnd > start && oldPlainText[oldEnd - 1] === plainText[newEnd - 1]) {
    oldEnd -= 1
    newEnd -= 1
  }
  return { start, end: oldEnd, insert: plainText.slice(start, newEnd) }
}

const reproducesPlainText = (oldPlainText: string, plainText: string, splice: Splice) =>
  splice.start >= 0 && splice.start <= splice.end && splice.end <= oldPlainText.length &&
  spliceString(oldPlainText, splice.start, splice.end, splice.insert) === plainText

/**
 * Mantine's `applyChangeToValue`: the markup value after the user edited
 * the plain text, a partly edited mention removed whole, and the caret.
 */
export const applyChangeToValue = (
  walk: MentionsWalk,
  plainTextValue: string,
  selection: { readonly selectionStartBefore: number; readonly selectionEndBefore: number; readonly selectionEndAfter: number },
  configs: ReadonlyArray<MentionConfig>
) => {
  const oldPlainTextValue = walk.plainText
  const selectionSplice = getSelectionSplice(oldPlainTextValue, plainTextValue, selection)
  const splice = reproducesPlainText(oldPlainTextValue, plainTextValue, selectionSplice)
    ? selectionSplice
    : getDiffSplice(oldPlainTextValue, plainTextValue)
  const { markupStart, markupEnd } = getMarkupRange(walk, splice.start, splice.end)
  const newValue = spliceString(walk.value, markupStart, markupEnd, splice.insert)
  return {
    value: newValue,
    removedMention: walkMentions(newValue, configs).spans.length < walk.spans.length,
    caretPlainTextIndex: mapMarkupIndex(walk, markupStart) + splice.insert.length
  }
}

/** Mantine's `insertMention`: the value with the query replaced by the mention's markup, and the caret after it. */
export const insertMention = (input: {
  readonly walk: MentionsWalk
  readonly config: MentionConfig
  readonly queryStart: number
  readonly queryEnd: number
  readonly id: string
  readonly display: string
  readonly appendSpace: boolean
}) => {
  const { walk, config, queryStart, queryEnd, id, display, appendSpace } = input
  const { markupStart, markupEnd } = getMarkupRange(walk, queryStart, queryEnd)
  const after = walk.value.slice(markupEnd)
  const space = appendSpace && !after.startsWith(" ") ? " " : ""
  const markup = config.serializer.insert({ id, display })
  return {
    value: walk.value.slice(0, markupStart) + markup + space + after,
    caret: queryStart + getMentionPlainText(config, id, display).length + (appendSpace ? 1 : 0)
  }
}

/** Mantine's `getSelectionStates`: each touched mention (by markup start) and how the selection touches it. */
export const getSelectionStates = (
  spans: ReadonlyArray<MentionSpan>,
  selectionStart: number,
  selectionEnd: number
): Map<number, MentionSelectionState> => {
  const states = new Map<number, MentionSelectionState>()
  for (const span of spans) {
    let state: MentionSelectionState | null = null
    if (selectionStart === selectionEnd) {
      const caret = selectionStart
      if (caret > span.plainStart && caret < span.plainEnd) state = "inside"
      else if (caret === span.plainStart || caret === span.plainEnd) state = "boundary"
    } else if (selectionStart < span.plainEnd && selectionEnd > span.plainStart) {
      state = selectionStart <= span.plainStart && selectionEnd >= span.plainEnd ? "full" : "partial"
    }
    if (state) states.set(span.markupStart, state)
  }
  return states
}

/** A source with its config and trigger regex: Mantine's `resolveSources`. */
export interface ResolvedMentionSource<Msg> {
  readonly sourceIndex: number
  readonly props: MentionOptions<Msg>
  readonly config: MentionConfig
  readonly regex: RegExp
}

export const resolveSources = <Msg>(sources: ReadonlyArray<MentionOptions<Msg>>): ReadonlyArray<ResolvedMentionSource<Msg>> =>
  sources.map((props, sourceIndex) => ({
    sourceIndex,
    props,
    config: toMentionConfig(props),
    regex: makeTriggerRegex(props.trigger ?? "@", { allowSpaceInQuery: props.allowSpaceInQuery })
  }))

/** The query being typed after a trigger. */
export interface MentionsQuery {
  readonly sourceIndex: number
  readonly query: string
  readonly queryStart: number
  readonly queryEnd: number
}

/** Mantine's `detectQuery`: the trigger and query right before the caret, if any. */
export const detectQuery = (
  plainText: string,
  caret: number,
  sources: ReadonlyArray<{ readonly sourceIndex: number; readonly regex: RegExp }>,
  spans: ReadonlyArray<MentionSpan> = []
): MentionsQuery | null => {
  const before = plainText.slice(0, caret)
  let active: MentionsQuery | null = null
  for (const source of sources) {
    const match = before.match(source.regex)
    const full = match?.groups?.mentionsFull ?? match?.[1]
    if (!match || full === undefined) continue
    const query = match.groups?.mentionsQuery ?? match[2] ?? ""
    const queryStart = before.length - full.length
    if (!active || queryStart > active.queryStart) {
      active = { sourceIndex: source.sourceIndex, query, queryStart, queryEnd: caret }
    }
  }
  if (!active) return null
  const queryStart = active.queryStart
  return spans.some((span) => span.plainStart < caret && span.plainEnd > queryStart) ? null : active
}

/** Mantine's `isQueryInText`: the query is still what the text holds at its end. */
export const isQueryInText = (
  query: MentionsQuery,
  plainText: string,
  sources: ReadonlyArray<{ readonly sourceIndex: number; readonly regex: RegExp }>,
  spans: ReadonlyArray<MentionSpan> = []
): boolean => {
  if (query.queryEnd > plainText.length) return false
  const detected = detectQuery(plainText, query.queryEnd, sources, spans)
  return detected !== null && detected.sourceIndex === query.sourceIndex &&
    detected.queryStart === query.queryStart && detected.query === query.query
}

export type HighlightSegment =
  | { readonly type: "text"; readonly text: string }
  | {
    readonly type: "mention"
    readonly text: string
    readonly key: string
    readonly id: string
    readonly display: string
    readonly trigger: string
    readonly plainStart: number
    readonly plainEnd: number
    readonly className?: string | undefined
    readonly style?: Html.Style | undefined
    readonly selectionState: MentionSelectionState | null
  }

/** Mantine's `buildHighlightSegments`: the highlighter's text and mention runs. */
export const buildHighlightSegments = (
  plainText: string,
  spans: ReadonlyArray<MentionSpan>,
  sources: ReadonlyArray<{ readonly props: { readonly className?: string | undefined; readonly style?: Html.Style | undefined } }>,
  selectionStates: Map<number, MentionSelectionState>
): ReadonlyArray<HighlightSegment> => {
  const segments: Array<HighlightSegment> = []
  let cursor = 0
  for (const span of spans) {
    if (span.plainStart > cursor) segments.push({ type: "text", text: plainText.slice(cursor, span.plainStart) })
    const source = sources[span.sourceIndex]
    segments.push({
      type: "mention",
      text: span.rendered,
      key: String(span.markupStart),
      id: span.id,
      display: span.display,
      trigger: span.trigger,
      plainStart: span.plainStart,
      plainEnd: span.plainEnd,
      className: source?.props.className,
      style: source?.props.style,
      selectionState: selectionStates.get(span.markupStart) ?? null
    })
    cursor = span.plainEnd
  }
  if (cursor < plainText.length) segments.push({ type: "text", text: plainText.slice(cursor) })
  return segments
}

const deburr = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "")

/** Mantine's `normalizeMatchText`. */
export const normalizeMatchText = (value: string, ignoreAccents?: boolean | undefined): string =>
  (ignoreAccents ? deburr(value) : value).toLowerCase()

/** Mantine's default filter of array data: the display (or id) contains the trimmed query. */
export const defaultMentionsFilter = (
  { query, items }: { readonly query: string; readonly items: ReadonlyArray<MentionItem> },
  ignoreAccents?: boolean | undefined
): ReadonlyArray<MentionItem> => {
  const normalizedQuery = normalizeMatchText(query, ignoreAccents).trim()
  if (normalizedQuery.length === 0) return items
  return items.filter((item) => normalizeMatchText(item.display ?? item.id, ignoreAccents).includes(normalizedQuery))
}

const capItems = (items: ReadonlyArray<MentionItem>, max: number | undefined) =>
  max === undefined ? items : items.slice(0, max)

const resolveResult = (result: MentionResult): ReadonlyArray<MentionItem> =>
  Array.isArray(result) ? result as ReadonlyArray<MentionItem> : (result as { readonly items: ReadonlyArray<MentionItem> }).items

/** Mantine's `getInputChangeType`. */
export const getInputChangeType = (inputType: string, removedMention: boolean): MentionsChangeReasonType => {
  const reasons: Record<string, MentionsChangeReasonType> = {
    insertFromPaste: "paste",
    deleteByCut: "cut",
    insertFromDrop: "insert-text",
    historyUndo: "undo",
    historyRedo: "redo"
  }
  return reasons[inputType] ?? (removedMention ? "mention-remove" : "input")
}

/** Mantine's `getCaretCoordinates`: where a caret index is drawn in a field, through a mirror element. */
export const getCaretCoordinates = (element: HTMLInputElement | HTMLTextAreaElement, position: number) => {
  const document = element.ownerDocument
  const view = document.defaultView
  if (!view) return { top: 0, left: 0, height: 0 }
  const isInput = element.nodeName === "INPUT"
  const computed = view.getComputedStyle(element)
  const mirror = document.createElement("div")
  const style = mirror.style as unknown as Record<string, string>
  if (isInput) style.whiteSpace = "nowrap"
  else {
    style.whiteSpace = "pre-wrap"
    style.wordWrap = "break-word"
  }
  style.position = "absolute"
  style.visibility = "hidden"
  for (const property of MIRROR_PROPERTIES) style[property] = (computed as unknown as Record<string, string>)[property] ?? ""
  style.overflow = "hidden"
  mirror.textContent = element.value.substring(0, position)
  if (isInput) mirror.textContent = mirror.textContent.replace(/\s/g, " ")
  const span = document.createElement("span")
  span.textContent = element.value.substring(position) || "."
  mirror.appendChild(span)
  document.body.appendChild(mirror)
  const coordinates = {
    top: span.offsetTop + (parseInt(computed.borderTopWidth, 10) || 0),
    left: span.offsetLeft + (parseInt(computed.borderLeftWidth, 10) || 0),
    height: parseInt(computed.lineHeight, 10) || parseInt(computed.fontSize, 10) || 0
  }
  document.body.removeChild(mirror)
  return coordinates
}

const MIRROR_PROPERTIES = [
  "direction",
  "boxSizing",
  "width",
  "height",
  "overflowX",
  "overflowY",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "fontStretch",
  "fontSize",
  "fontSizeAdjust",
  "lineHeight",
  "fontFamily",
  "textAlign",
  "textTransform",
  "textIndent",
  "textDecoration",
  "letterSpacing",
  "wordSpacing",
  "tabSize"
]

// ---------------------------------------------------------------------------
// MentionsState: the interaction state Mantine keeps in hooks
// ---------------------------------------------------------------------------

const Selection = Schema.Struct({ start: Schema.Number, end: Schema.Number })

const Query = Schema.Struct({
  sourceIndex: Schema.Number,
  query: Schema.String,
  queryStart: Schema.Number,
  queryEnd: Schema.Number
})

const HistoryEntry = Schema.Struct({ value: Schema.String, caret: Schema.Number, caretBefore: Schema.Number })

/** At most this many undo entries, and typing within this many ms is one entry (Mantine's history). */
const MAX_HISTORY = 100
const COALESCE_MS = 400

export const MentionsStateProps = Schema.Struct({
  /** The markup value, newlines normalized. */
  value: Schema.String,
  singleLine: Schema.Boolean,
  interactive: Schema.Boolean,
  inline: Schema.Boolean,
  /** A `nothingFoundMessage` was given. */
  hasNothingFound: Schema.Boolean,
  /** The resolved sources (with their functions). */
  sources: Schema.Any,
  /** `filter`: a function, `false`, or left out. */
  filter: Schema.Any
})
export type MentionsStateProps = typeof MentionsStateProps.Type

export const MentionsStateModel = Schema.Struct({
  selection: Selection,
  /** The query detected at the last edit or caret move (Mantine's proposed query). */
  query: Schema.NullOr(Query),
  /** The highlighted suggestion and the options it was chosen among. */
  highlight: Schema.Struct({ key: Schema.String, id: Schema.NullOr(Schema.String) }),
  /** The query whose inline suggestion Escape dismissed. */
  dismissedInline: Schema.NullOr(Schema.String),
  /** Where the caret anchor goes, measured. */
  caret: Schema.NullOr(Schema.Struct({ top: Schema.Number, left: Schema.Number, height: Schema.Number })),
  /** The caret to put back after an edit, and a counter that asks the mount to. */
  restore: Schema.Struct({ caret: Schema.Number, token: Schema.Number }),
  history: Schema.Struct({
    entries: Schema.Array(HistoryEntry),
    index: Schema.Number,
    lastType: Schema.NullOr(Schema.String),
    lastTime: Schema.Number
  }),
  pendingEdit: Schema.NullOr(Schema.Struct({ ...HistoryEntry.fields, type: Schema.String })),
  /** An async source's last results. */
  async: Schema.Struct({
    sourceIndex: Schema.Number,
    query: Schema.NullOr(Schema.String),
    items: Schema.Any,
    loading: Schema.Boolean,
    error: Schema.Any,
    generation: Schema.Number
  }),
  notified: Schema.NullOr(Schema.String)
})
export type MentionsStateModel = typeof MentionsStateModel.Type

export const MentionsStateMessage = UiSchema.TaggedEnum({
  ChangedField: { value: Schema.String, selectionStart: Schema.Number, inputType: Schema.String, composing: Schema.Boolean },
  ChangedFieldSelection: { start: Schema.Number, end: Schema.Number },
  BlurredField: {},
  PressedFieldKey: {
    key: Schema.String,
    shift: Schema.Boolean,
    ctrl: Schema.Boolean,
    meta: Schema.Boolean,
    selectionStart: Schema.Number,
    selectionEnd: Schema.Number
  },
  PickedSuggestion: { id: Schema.String },
  PressedMention: { caret: Schema.Number },
  CompletedMeasureCaret: { top: Schema.Number, left: Schema.Number, height: Schema.Number },
  CutField: { value: Schema.String, caret: Schema.Number, caretBefore: Schema.Number },
  PastedField: { value: Schema.String, caret: Schema.Number, caretBefore: Schema.Number },
  ChangedValue: { value: Schema.String, time: Schema.Number },
  SucceededLoadSuggestions: { sourceIndex: Schema.Number, query: Schema.String, items: Schema.Any },
  FailedLoadSuggestions: { sourceIndex: Schema.Number, query: Schema.String, error: Schema.Any }
})
export type MentionsStateMessage = typeof MentionsStateMessage.Type

export const MentionsStateEvents = UiSchema.TaggedEnum({
  /** Asks for a new value, with Mantine's `onChange` payload. */
  RequestedValue: { payload: Schema.Any },
  /** A suggestion was inserted (Mantine's `onAdd` of its source). */
  Added: { sourceIndex: Schema.Number, id: Schema.String, display: Schema.String, startPos: Schema.Number, endPos: Schema.Number },
  /** The caret or selection moved (Mantine's `onSelectionChange`). */
  ChangedSelection: { start: Schema.Number, end: Schema.Number, mentions: Schema.Any }
})
export type MentionsStateEvents = typeof MentionsStateEvents.Type

/** Loads an async source's suggestions, after `debounceMs`; a new query interrupts it. */
export const LoadMentionSuggestions = Command.make(
  "LoadMentionSuggestions",
  {
    args: { load: Schema.Any, sourceIndex: Schema.Number, query: Schema.String, debounceMs: Schema.Number, maxSuggestions: Schema.Any },
    mode: "switch"
  },
  ({ load, sourceIndex, query, debounceMs, maxSuggestions }) =>
    Effect.sleep(debounceMs).pipe(
      Effect.andThen(Effect.tryPromise({
        try: (signal) => Promise.resolve().then(() => (load as MentionDataFn)(query, { signal })),
        catch: (error) => error
      })),
      Effect.match({
        onSuccess: (result) =>
          MentionsStateMessage.SucceededLoadSuggestions({ sourceIndex, query, items: capItems(resolveResult(result), maxSuggestions) }),
        onFailure: (error) => {
          const cause = (error as { readonly cause?: unknown }).cause
          return MentionsStateMessage.FailedLoadSuggestions({ sourceIndex, query, error: cause ?? error })
        }
      })
    )
)

/** Mount on the field: caret restore and measure, overlay scroll sync, clipboard, focus from the input's box. */
export const TrackMentionsField = Mount.makeStream(
  "TrackMentionsField",
  {
    args: {
      restoreCaret: Schema.Number,
      restoreToken: Schema.Number,
      measureAt: Schema.NullOr(Schema.Number),
      measureKey: Schema.String,
      singleLine: Schema.Boolean,
      interactive: Schema.Boolean,
      walk: Schema.Any,
      configs: Schema.Any
    }
  },
  (node: HTMLTextAreaElement | HTMLInputElement, args, changes) =>
    Stream.callback<MentionsStateMessage>((queue) => {
      let current = args
      let token = args.restoreToken
      let measured = ""
      const send = (message: MentionsStateMessage) => Queue.offerUnsafe(queue, message)
      const overlays = () => Array.from(node.parentElement?.children ?? []).filter((el) => el !== node) as Array<HTMLElement>
      const syncScroll = () => {
        for (const overlay of overlays()) {
          overlay.scrollTop = node.scrollTop
          overlay.scrollLeft = node.scrollLeft
        }
      }
      const measure = () => {
        if (current.measureAt === null) return
        const coords = getCaretCoordinates(node, current.measureAt)
        send(MentionsStateMessage.CompletedMeasureCaret({
          top: current.singleLine ? 0 : coords.top - node.scrollTop,
          left: coords.left - node.scrollLeft,
          height: current.singleLine ? node.clientHeight : coords.height
        }))
      }
      const onChange = (next: typeof args) => {
        current = next
        if (next.restoreToken !== token) {
          token = next.restoreToken
          if (node.ownerDocument.activeElement === node) node.setSelectionRange(next.restoreCaret, next.restoreCaret)
        }
        syncScroll()
        if (next.measureKey !== measured) {
          measured = next.measureKey
          measure()
        }
      }
      const CLIPBOARD_TYPE = "application/x-mantine-mentions"
      const writeClipboard = (event: ClipboardEvent, widen: boolean) => {
        const walk = current.walk as MentionsWalk
        const start0 = node.selectionStart ?? 0
        const end0 = node.selectionEnd ?? 0
        if (start0 === end0 || !event.clipboardData) return null
        const range = getMarkupRange(walk, start0, end0)
        const start = widen ? mapMarkupIndex(walk, range.markupStart) : start0
        const end = widen ? mapMarkupIndex(walk, range.markupEnd) : end0
        const states = getSelectionStates(walk.spans, start, end)
        const covers = states.size > 0 && [...states.values()].every((state) => state === "full")
        event.preventDefault()
        event.clipboardData.setData("text/plain", walk.plainText.slice(start, end))
        if (covers) event.clipboardData.setData(CLIPBOARD_TYPE, walk.value.slice(range.markupStart, range.markupEnd))
        return { ...range, start, end }
      }
      const onCopy = (event: ClipboardEvent) => {
        if (!event.defaultPrevented) writeClipboard(event, false)
      }
      const onCut = (event: ClipboardEvent) => {
        if (event.defaultPrevented || !current.interactive) return
        const walk = current.walk as MentionsWalk
        const range = writeClipboard(event, true)
        if (!range) return
        send(MentionsStateMessage.CutField({
          value: walk.value.slice(0, range.markupStart) + walk.value.slice(range.markupEnd),
          caret: range.start,
          caretBefore: range.end
        }))
      }
      const onPaste = (event: ClipboardEvent) => {
        if (event.defaultPrevented || !current.interactive) return
        const markup = event.clipboardData?.getData(CLIPBOARD_TYPE)
        if (!markup) return
        const walk = current.walk as MentionsWalk
        const configs = current.configs as ReadonlyArray<MentionConfig>
        const inserted = normalizeNewlines(markup, current.singleLine)
        const insertedPlainText = getPlainText(inserted, configs)
        if (insertedPlainText !== normalizeNewlines(event.clipboardData!.getData("text/plain"), current.singleLine)) return
        const start = node.selectionStart ?? 0
        const end = node.selectionEnd ?? 0
        const range = getMarkupRange(walk, start, end)
        const value = walk.value.slice(0, range.markupStart) + inserted + walk.value.slice(range.markupEnd)
        if (node.maxLength >= 0 && getPlainText(value, configs).length > node.maxLength) return
        event.preventDefault()
        send(MentionsStateMessage.PastedField({ value, caret: mapMarkupIndex(walk, range.markupStart) + insertedPlainText.length, caretBefore: end }))
      }
      const onScroll = () => {
        syncScroll()
        measure()
      }
      // Mantine's `onClick`: a press syncs the selection and the query, even
      // when the caret didn't move (no `selectionchange`), as after a blur.
      const onClick = () =>
        send(MentionsStateMessage.ChangedFieldSelection({ start: node.selectionStart ?? 0, end: node.selectionEnd ?? 0 }))
      // Mantine's `onMouseDown` on the input's box: a press on the box itself focuses the field.
      const box = node.closest("[data-no-overflow]") as HTMLElement | null
      const onBoxMouseDown = (event: MouseEvent) => {
        if (event.target === event.currentTarget) {
          event.preventDefault()
          node.focus()
        }
      }
      const controller = new AbortController()
      const { signal } = controller
      return Effect.acquireRelease(
        Effect.sync(() => {
          node.addEventListener("copy", onCopy as EventListener, { signal })
          node.addEventListener("cut", onCut as EventListener, { signal })
          node.addEventListener("paste", onPaste as EventListener, { signal })
          node.addEventListener("scroll", onScroll, { signal })
          node.addEventListener("click", onClick, { signal })
          box?.addEventListener("mousedown", onBoxMouseDown, { signal })
        }).pipe(Effect.tap(() => Effect.forkScoped(Stream.runForEach(changes, (next) => Effect.sync(() => onChange(next)))))),
        () => Effect.sync(() => controller.abort())
      )
    })
)

const INTERACTIVE_SELECTOR =
  "a[href], button, input, select, textarea, label, [tabindex], [contenteditable=\"\"], [contenteditable=\"true\"], [role=\"button\"], [role=\"link\"]"

/** Mount on the highlighter: a press on a rendered mention puts the caret before or after it. */
export const TrackMentionPresses = Mount.makeStream(
  "TrackMentionPresses",
  { args: { mentions: Schema.Array(Schema.Struct({ plainStart: Schema.Number, plainEnd: Schema.Number })) } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<MentionsStateMessage>((queue) => {
      let current = args
      const onMouseDown = (event: MouseEvent) => {
        const target = event.target as Element | null
        const mention = target?.closest("[data-trigger]") as HTMLElement | null
        if (!mention || !node.contains(mention)) return
        const interactive = target?.closest(INTERACTIVE_SELECTOR)
        if (interactive && mention.contains(interactive)) return
        const index = Array.from(node.querySelectorAll("[data-trigger]")).indexOf(mention)
        const segment = current.mentions[index]
        if (!segment) return
        event.preventDefault()
        const rect = mention.getBoundingClientRect()
        const caret = event.clientX < rect.left + rect.width / 2 ? segment.plainStart : segment.plainEnd
        const field = node.parentElement?.querySelector("textarea, input") as HTMLTextAreaElement | HTMLInputElement | null
        field?.focus()
        field?.setSelectionRange(caret, caret)
        Queue.offerUnsafe(queue, MentionsStateMessage.PressedMention({ caret }))
      }
      const controller = new AbortController()
      return Effect.acquireRelease(
        Effect.sync(() => node.addEventListener("mousedown", onMouseDown, { signal: controller.signal })).pipe(
          Effect.tap(() => Effect.forkScoped(Stream.runForEach(changes, (next) => Effect.sync(() => (current = next)))))
        ),
        () => Effect.sync(() => controller.abort())
      )
    })
)

/** What a query resolves to: Mantine's `useMentionsQuery` state. */
export interface MentionsQueryState {
  readonly items: ReadonlyArray<MentionItem>
  readonly loading: boolean
  readonly error: unknown
  readonly generation: number
}

const EMPTY_QUERY_STATE: MentionsQueryState = { items: [], loading: false, error: null, generation: 0 }
const LOADING_QUERY_STATE: MentionsQueryState = { items: [], loading: true, error: null, generation: 0 }

/** Everything `MentionsState` derives from its props and Model for a render. */
export interface MentionsDerived {
  readonly sources: ReadonlyArray<ResolvedMentionSource<any>>
  readonly configs: ReadonlyArray<MentionConfig>
  readonly walk: MentionsWalk
  readonly selection: { readonly start: number; readonly end: number }
  readonly segments: ReadonlyArray<HighlightSegment>
  readonly query: MentionsQuery | null
  readonly activeSource: ResolvedMentionSource<any> | null
  readonly queryState: MentionsQueryState
  readonly suggestions: ReadonlyArray<MentionItem>
  readonly opened: boolean
  readonly highlighted: string | null
  readonly optionsKey: string
  readonly inlineItem: MentionItem | undefined
  readonly inlineCompletion: string
  readonly caret: { readonly top: number; readonly left: number; readonly height: number } | null
}

const derive = (props: MentionsStateProps, model: MentionsStateModel): MentionsDerived => {
  const sources = props.sources as ReadonlyArray<ResolvedMentionSource<any>>
  const configs = sources.map((source) => source.config)
  const walk = walkMentions(props.value, configs)
  const { plainText } = walk
  const selection = model.selection
  const selectionStates = getSelectionStates(walk.spans, selection.start, selection.end)
  const segments = buildHighlightSegments(plainText, walk.spans, sources, selectionStates)
  const query = model.query && isQueryInText(model.query, plainText, sources, walk.spans) ? model.query : null
  const activeSource = query ? sources[query.sourceIndex] ?? null : null
  let queryState = EMPTY_QUERY_STATE
  if (props.interactive && query && activeSource) {
    const data = activeSource.props.data
    if (typeof data === "function") {
      queryState = model.async.sourceIndex === activeSource.sourceIndex && model.async.query === query.query
        ? {
          items: model.async.items as ReadonlyArray<MentionItem>,
          loading: model.async.loading,
          error: model.async.error,
          generation: model.async.generation
        }
        : LOADING_QUERY_STATE
    } else {
      const items = data ?? []
      const filter = props.filter as false | MentionsFilter | undefined
      queryState = {
        items: capItems(
          filter === false
            ? items
            : filter
            ? filter({ query: query.query, items })
            : defaultMentionsFilter({ query: query.query, items }, activeSource.props.ignoreAccents),
          activeSource.props.maxSuggestions
        ),
        loading: false,
        error: null,
        generation: 0
      }
    }
  }
  const suggestions = queryState.items
  const hasOptions = suggestions.length > 0
  const opened = props.interactive && !props.inline && query != null &&
    (queryState.loading || !!queryState.error || hasOptions || props.hasNothingFound || !!activeSource?.props.renderEmpty)
  const optionsKey = `${query?.sourceIndex}\u0000${query?.query}\u0000${queryState.generation}\u0000${suggestions.map((item) => item.id).join("\u0000")}`
  // Mantine selects the first option whenever the options change.
  const highlighted = opened && hasOptions
    ? (model.highlight.key === optionsKey && model.highlight.id !== null && suggestions.some((item) => item.id === model.highlight.id)
      ? model.highlight.id
      : suggestions[0]!.id)
    : null
  // Mantine's inline suggestion.
  const queryKey = query ? `${query.sourceIndex}:${query.queryStart}:${query.query}` : null
  const canSuggest = props.inline && query != null && !queryState.loading && queryKey !== model.dismissedInline &&
    selection.start === selection.end && plainText.slice(query.queryEnd).split("\n")[0] === ""
  const normalizedQuery = query ? normalizeMatchText(query.query, activeSource?.props.ignoreAccents) : ""
  const candidate = canSuggest
    ? suggestions.find((item) => normalizeMatchText(item.display ?? item.id, activeSource?.props.ignoreAccents).startsWith(normalizedQuery))
    : undefined
  const display = candidate ? candidate.display ?? candidate.id : ""
  const inlineCompletion = candidate && query ? display.slice(query.query.length) : ""
  const inlineItem = inlineCompletion ? candidate : undefined
  return {
    sources,
    configs,
    walk,
    selection,
    segments,
    query,
    activeSource,
    queryState,
    suggestions,
    opened,
    highlighted,
    optionsKey,
    inlineItem,
    inlineCompletion,
    caret: model.caret
  }
}

type Step = any

const queryKeyOf = (query: MentionsQuery | null) => query === null ? null : `${query.sourceIndex}\u0000${query.query}`

/**
 * Mantine's Mentions hooks as a headless component: the caret, the active
 * query, the highlighted suggestion, the undo history, async results and
 * the measured caret. It asks for each new value with Mantine's payload.
 */
export const MentionsState = Html.component({
  name: "MentionsState",
  props: MentionsStateProps,
  model: MentionsStateModel,
  message: MentionsStateMessage,
  events: MentionsStateEvents,
  restore: false
}).make({
  init: ({ props }) => {
    const sources = props.sources as ReadonlyArray<ResolvedMentionSource<any>>
    const plain = walkMentions(props.value, sources.map((source) => source.config)).plainText.length
    return {
      selection: { start: 0, end: 0 },
      query: null,
      highlight: { key: "", id: null },
      dismissedInline: null,
      caret: null,
      restore: { caret: 0, token: 0 },
      history: { entries: [{ value: props.value, caret: plain, caretBefore: plain }], index: 0, lastType: null, lastTime: 0 },
      pendingEdit: null,
      async: { sourceIndex: -1, query: null, items: [], loading: false, error: null, generation: 0 },
      notified: null
    }
  },
  update: ($, message): ReturnType<typeof $.emit> | MentionsStateModel => {
    const props = $.props
    const state = derive(props, $.model)
    const { walk, configs, sources } = state

    // The selection moved: tell `onSelectionChange` once per selection and value.
    const notify = (step: Step, start: number, end: number, nextWalk: MentionsWalk): Step => {
      const key = `${start}:${end}:${nextWalk.value}`
      if (step.model.notified === key) return step
      const states = getSelectionStates(nextWalk.spans, start, end)
      return step.evolve({ notified: key }).emit(MentionsStateEvents.ChangedSelection({
        start,
        end,
        mentions: nextWalk.spans.filter((span) => states.has(span.markupStart)).map(toMentionOccurrence)
      }))
    }

    // Sets the query, and starts loading an async source's results for a new one.
    const withQuery = (step: Step, query: MentionsQuery | null): Step => {
      let next = step.evolve({ query })
      const source = query ? sources[query.sourceIndex] : undefined
      const data = source?.props.data
      if (props.interactive && query && source && typeof data === "function") {
        const async = step.model.async
        if (queryKeyOf(query) !== (async.query === null ? null : `${async.sourceIndex}\u0000${async.query}`) || async.error) {
          const same = async.sourceIndex === source.sourceIndex && async.query === query.query
          next = next.evolve({
            async: same
              ? { ...async, loading: true, error: null }
              : { sourceIndex: source.sourceIndex, query: query.query, items: [], loading: true, error: null, generation: async.generation }
          }).run(LoadMentionSuggestions.make({
            load: data,
            sourceIndex: source.sourceIndex,
            query: query.query,
            debounceMs: source.props.debounceMs ?? 0,
            maxSuggestions: source.props.maxSuggestions
          }))
        }
      }
      return next
    }

    const detect = (nextWalk: MentionsWalk, caret: number) =>
      props.interactive ? detectQuery(nextWalk.plainText, caret, sources, nextWalk.spans) : null

    // Mantine's `applyEdit` + `updateActiveQuery`.
    const commitEdit = (
      step: Step,
      newValue: string,
      caret: number,
      caretBefore: number,
      type: MentionsChangeReasonType,
      mentionId?: string
    ): Step => {
      const nextWalk = walkMentions(normalizeNewlines(newValue, props.singleLine), configs)
      const payload: MentionsChangePayload = {
        value: nextWalk.value,
        plainTextValue: nextWalk.plainText,
        idValue: getIdText(nextWalk, configs),
        mentions: nextWalk.spans.map(toMentionOccurrence),
        ...(mentionId === undefined ? {} : { mentionId }),
        previousValue: walk.value,
        reason: { type }
      }
      let next = step.emit(MentionsStateEvents.RequestedValue({ payload })).evolve({
        pendingEdit: type === "undo" || type === "redo" ? null : { value: nextWalk.value, caret, caretBefore, type },
        selection: { start: caret, end: caret },
        restore: { caret, token: step.model.restore.token + 1 }
      })
      next = notify(next, caret, caret, nextWalk)
      return withQuery(next, type === "mention-add" ? null : detect(nextWalk, caret))
    }

    const syncSelection = (step: Step, start: number, end: number): Step => {
      const next = notify(step.evolve({ selection: { start, end } }), start, end, walk)
      return withQuery(next, start === end ? detect(walk, start) : null)
    }

    const submit = (step: Step, id: string): Step => {
      const item = state.suggestions.find((suggestion) => suggestion.id === id)
      const source = state.activeSource
      const query = state.query
      if (!source || !query || !item) return step
      const display = item.display ?? item.id
      const insertion = insertMention({
        walk,
        config: source.config,
        queryStart: query.queryStart,
        queryEnd: query.queryEnd,
        id: item.id,
        display,
        appendSpace: source.props.appendSpaceOnAdd ?? false
      })
      return commitEdit(step, insertion.value, insertion.caret, query.queryEnd, "mention-add", item.id)
        .emit(MentionsStateEvents.Added({
          sourceIndex: source.sourceIndex,
          id: item.id,
          display,
          startPos: query.queryStart,
          endPos: query.queryEnd
        }))
    }

    const move = (step: Step, delta: 1 | -1): Step => {
      const items = state.suggestions
      if (items.length === 0) return step
      const index = items.findIndex((item) => item.id === state.highlighted)
      // Mantine's store loops by default.
      const nextIndex = index === -1 ? (delta === 1 ? 0 : items.length - 1) : (index + delta + items.length) % items.length
      return step.evolve({ highlight: { key: state.optionsKey, id: items[nextIndex]!.id } })
    }

    return MentionsStateMessage.match(message, {
      ChangedField: ({ value, selectionStart, inputType }) => {
        const nextPlainText = normalizeNewlines(value, props.singleLine)
        const before = $.model.selection
        const result = applyChangeToValue(walk, nextPlainText, {
          selectionStartBefore: before.start,
          selectionEndBefore: before.end,
          selectionEndAfter: selectionStart
        }, configs)
        return commitEdit($, result.value, result.caretPlainTextIndex, before.end, getInputChangeType(inputType, result.removedMention))
      },
      ChangedFieldSelection: ({ start, end }) => syncSelection($, start, end),
      PressedMention: ({ caret }) => syncSelection($, caret, caret),
      BlurredField: () => withQuery($, null),
      PressedFieldKey: ({ key, shift, ctrl, meta, selectionStart, selectionEnd }) => {
        const step = $.evolve({ selection: { start: selectionStart, end: selectionEnd } })
        if (meta || ctrl) {
          const lower = key.toLowerCase()
          if (lower === "z" || lower === "y") {
            const history = $.model.history
            const redo = lower === "y" || shift
            if (redo) {
              if (history.index >= history.entries.length - 1) return step
              const entry = history.entries[history.index + 1]!
              return commitEdit(step.evolve({ history: { ...history, index: history.index + 1, lastType: null } }), entry.value, entry.caret, entry.caret, "redo")
            }
            if (history.index <= 0) return step
            const undone = history.entries[history.index]!
            const entry = history.entries[history.index - 1]!
            return commitEdit(step.evolve({ history: { ...history, index: history.index - 1, lastType: null } }), entry.value, undone.caretBefore, undone.caretBefore, "undo")
          }
          return step
        }
        if (props.inline) {
          const item = state.inlineItem
          if (!item || !state.query) return step
          if (key === "Escape") {
            const query = state.query
            return step.evolve({ dismissedInline: `${query.sourceIndex}:${query.queryStart}:${query.query}` })
          }
          return submit(step, item.id)
        }
        if (!state.opened) return step
        if (key === "ArrowDown") return move(step, 1)
        if (key === "ArrowUp") return move(step, -1)
        if (key === "Escape") return withQuery(step, null)
        if (state.highlighted !== null) return submit(step, state.highlighted)
        return step
      },
      PickedSuggestion: ({ id }) => submit($, id),
      CompletedMeasureCaret: (caret) => $.evolve({ caret }),
      CutField: ({ value, caret, caretBefore }) => commitEdit($, value, caret, caretBefore, "cut"),
      PastedField: ({ value, caret, caretBefore }) => commitEdit($, value, caret, caretBefore, "paste"),
      ChangedValue: ({ value, time }) => {
        // Mantine's `useMentionsValue` effect: record the edit, or the outside change.
        const pending = $.model.pendingEdit
        const history = $.model.history
        const plainLength = walk.plainText.length
        const entry = pending && pending.value === value
          ? { value, caret: pending.caret, caretBefore: pending.caretBefore, type: pending.type }
          : { value, caret: plainLength, caretBefore: plainLength, type: "external" }
        const current = history.entries[history.index]!
        if (current.value === value) return $.evolve({ pendingEdit: null })
        if (entry.type === "input" && history.lastType === "input" && time - history.lastTime < COALESCE_MS) {
          const entries = history.entries.slice()
          entries[history.index] = { value, caret: entry.caret, caretBefore: current.caretBefore }
          return $.evolve({ pendingEdit: null, history: { ...history, entries, lastType: entry.type, lastTime: time } })
        }
        let entries = [...history.entries.slice(0, history.index + 1), { value, caret: entry.caret, caretBefore: entry.caretBefore }]
        if (entries.length > MAX_HISTORY) entries = entries.slice(1)
        return $.evolve({
          pendingEdit: null,
          history: { entries, index: entries.length - 1, lastType: entry.type, lastTime: time }
        })
      },
      SucceededLoadSuggestions: ({ sourceIndex, query, items }) =>
        $.evolve({
          async: { sourceIndex, query, items, loading: false, error: null, generation: $.model.async.generation + 1 }
        }),
      FailedLoadSuggestions: ({ sourceIndex, query, error }) =>
        $.evolve({
          async: { sourceIndex, query, items: [], loading: false, error: error ?? true, generation: $.model.async.generation + 1 }
        })
    })
  },
  subscriptions: ({ props }) => [
    Subscription.make(
      "value",
      props.value,
      (value: string) =>
        Stream.fromEffect(Effect.map(Clock.currentTimeMillis, (time) => MentionsStateMessage.ChangedValue({ value, time })))
    )
  ],
  parts: (p, model) => {
    const props = p.props
    const state = derive(props, model)
    const keyHandled = (payload: Html.KeyPayload): boolean => {
      if (!props.interactive || payload.composing) return false
      if (payload.meta || payload.ctrl) {
        const key = payload.key.toLowerCase()
        if (key !== "z" && key !== "y") return false
        const history = model.history
        return key === "y" || payload.shift ? history.index < history.entries.length - 1 : history.index > 0
      }
      if (props.inline) {
        if (!state.inlineItem) return false
        return payload.key === "Escape" || payload.key === "Enter" || (payload.key === "Tab" && !payload.shift) ||
          (payload.key === "ArrowRight" && (payload.selectionStart ?? 0) === state.walk.plainText.length)
      }
      if (!state.opened) return false
      if (payload.key === "ArrowDown" || payload.key === "ArrowUp" || payload.key === "Escape") return true
      return (payload.key === "Enter" || (payload.key === "Tab" && !payload.shift)) && state.highlighted !== null
    }
    const onKey = (payload: Html.KeyPayload) =>
      keyHandled(payload)
        ? MentionsStateMessage.PressedFieldKey({
          key: payload.key,
          shift: payload.shift,
          ctrl: payload.ctrl,
          meta: payload.meta,
          selectionStart: payload.selectionStart ?? 0,
          selectionEnd: payload.selectionEnd ?? 0
        })
        : undefined
    const mount = TrackMentionsField({
      restoreCaret: model.restore.caret,
      restoreToken: model.restore.token,
      measureAt: state.query ? state.query.queryStart : null,
      measureKey: state.query ? `${state.query.queryStart}\u0000${state.walk.value}` : "",
      singleLine: props.singleLine,
      interactive: props.interactive,
      walk: state.walk,
      configs: state.configs
    })
    const bind = <B>(b: B): B =>
      (b as any)
        .on("input", ({ value, selectionStart, inputType, composing }: Html.ValuePayload) =>
          MentionsStateMessage.ChangedField({ value, selectionStart: selectionStart ?? value.length, inputType, composing }))
        .on("selectionchange", ({ selectionStart, selectionEnd }: Html.SelectionPayload) =>
          MentionsStateMessage.ChangedFieldSelection({ start: selectionStart ?? 0, end: selectionEnd ?? 0 }))
        .on("keydown", onKey, { preventDefault: true })
        .on("blur", () => MentionsStateMessage.BlurredField())
        .onMount(mount)
    return {
      ...state,
      /** The textarea of a multi-line field. */
      textarea: p.part("textarea", (b) => bind(b)),
      /** The input of a single-line field. */
      input: p.part("input", (b) => bind(b)),
      /** The highlighter: presses on rendered mentions move the caret. */
      highlighter: p.part("div", (b) =>
        b.onMount(TrackMentionPresses({
          mentions: state.segments.flatMap((segment) =>
            segment.type === "mention" ? [{ plainStart: segment.plainStart, plainEnd: segment.plainEnd }] : []
          )
        }))),
      /** A suggestion: a press inserts it. */
      option: p.part("div", (b, id: string) => b.on("click", () => MentionsStateMessage.PickedSuggestion({ id })))
    }
  }
})

// ---------------------------------------------------------------------------
// Mentions
// ---------------------------------------------------------------------------

export type MentionsSelector =
  | InputBaseSelector
  | "field"
  | "highlighter"
  | "highlight"
  | "nothingFound"
  | "inlineSuggestion"
  | "inlineSuggestionPrefix"
  | "inlineSuggestionText"
  | Exclude<ComboboxSelector, "search" | "header" | "footer" | "group" | "groupLabel" | "empty">

export interface MentionsOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "multiline">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<MentionsSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  /** The markup value. The caller owns it; `\r\n` is normalized to `\n`. */
  readonly value: string
  readonly onChange?: ((payload: MentionsChangePayload) => NoInfer<Msg> | undefined) | undefined
  /** The mention sources: Mantine's `Mentions.Mention` children. */
  readonly sources: ReadonlyArray<MentionOptions<Msg>>
  /** An `<input>` instead of a `<textarea>`. */
  readonly singleLine?: boolean | undefined
  readonly minRows?: number | undefined
  readonly maxRows?: number | undefined
  /** `caret` by default: the dropdown opens at the query; `left` at the field's edge. */
  readonly anchorMode?: "caret" | "left" | undefined
  /** `below` by default. */
  readonly suggestionsPlacement?: "auto" | "above" | "below" | undefined
  /** `overlay` by default; `inline` shows the completion as ghost text. */
  readonly suggestionsDisplay?: "overlay" | "inline" | undefined
  readonly onSelectionChange?:
    | ((selection: { readonly start: number; readonly end: number }, mentions: ReadonlyArray<MentionOccurrence>) => NoInfer<Msg> | undefined)
    | undefined
  /** Filters array data; `false` keeps every item (server-driven). */
  readonly filter?: false | MentionsFilter | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  /** `Loading…` by default. */
  readonly loadingMessage?: View.Input<Msg> | undefined
  /** `Failed to load suggestions` by default. */
  readonly errorMessage?: View.Input<Msg> | undefined
  readonly renderMention?: ((input: MentionsRenderMentionInput) => View.Input<Msg>) | undefined
  /** `220` by default. */
  readonly maxDropdownHeight?: number | string | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  /** `Suggestions` by default. */
  readonly a11ySuggestionsListLabel?: string | undefined
  /** `static` disables every interaction. */
  readonly mode?: "interactive" | "static" | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly readOnly?: boolean | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly placeholder?: string | undefined
  /** `false` by default. */
  readonly spellCheck?: boolean | undefined
  readonly maxLength?: number | undefined
  readonly autoFocus?: boolean | undefined
  readonly "aria-label"?: string | undefined
  /** Extra attributes on the field (Mantine's textarea props). */
  readonly fieldAttrs?: Readonly<Record<string, string | undefined>> | undefined
}

const defaultProps: Partial<MentionsOptions<unknown>> = {
  singleLine: false,
  anchorMode: "caret",
  suggestionsPlacement: "below",
  suggestionsDisplay: "overlay",
  spellCheck: false,
  mode: "interactive",
  size: "sm",
  loadingMessage: "Loading…",
  errorMessage: "Failed to load suggestions",
  a11ySuggestionsListLabel: "Suggestions"
}

export const Mentions = <Msg>(h: Html.H<Msg>, options: MentionsOptions<Msg>) => {
  const props = useProps("Mentions", defaultProps as Partial<MentionsOptions<Msg>>, options)
  const { theme, singleLine, disabled, readOnly, required, unstyled } = props
  const size = (props.size ?? "sm") as string
  const interactive = props.mode === "interactive" && !disabled && !readOnly
  const sources = resolveSources(props.sources)
  const value = normalizeNewlines(props.value, singleLine)
  const getStyles = createStyles<MentionsSelector, typeof props>({
    name: "Mentions",
    classes: MentionsClasses,
    props,
    varsResolver: () => ({ highlight: { "--mentions-highlight-color": undefined, "--mentions-highlight-bg": undefined } })
  })
  const keyed = props.key === undefined ? {} : { key: props.key }
  return MentionsState(h, {
    ...keyed,
    props: {
      value,
      singleLine: singleLine === true,
      interactive,
      inline: props.suggestionsDisplay === "inline",
      hasNothingFound: present(props.nothingFoundMessage),
      sources,
      filter: props.filter
    },
    onEmit: {
      RequestedValue: ({ payload }) => props.onChange?.(payload as MentionsChangePayload),
      Added: ({ sourceIndex, id, display, startPos, endPos }) =>
        sources[sourceIndex]?.props.onAdd?.({ id, display, startPos, endPos }),
      ChangedSelection: ({ start, end, mentions }) =>
        props.onSelectionChange?.({ start, end }, mentions as ReadonlyArray<MentionOccurrence>)
    },
    view: (mentionsState) => {
      const { walk, query, activeSource, queryState } = mentionsState
      const plainText = walk.plainText
      const caretMode = props.anchorMode === "caret"
      return Combobox(h, {
        ...keyed,
        staticSelector: "Mentions",
        theme,
        classNames: props.classNames as any,
        styles: props.styles as any,
        unstyled,
        size,
        readOnly,
        position: props.suggestionsPlacement === "above" ? "top-start" : "bottom-start",
        middlewares: { flip: props.suggestionsPlacement === "auto", shift: true },
        width: caretMode ? "max-content" : "target",
        ...props.comboboxProps,
        opened: mentionsState.opened,
        items: mentionsState.suggestions.map((item) => ({ value: item.id, label: item.display ?? item.id })),
        view: (combobox) => {
          const wrapper = resolveInputWrapper(h, { ...props, size } as any, { staticSelector: "Mentions", idName: "Mentions" })
          const field = (singleLine ? mentionsState.input(h.input) : mentionsState.textarea(h.textarea)) as any
          const fieldStyles = getStyles("field")
          const control = field
            .class(fieldStyles.className)
            .style(fieldStyles.style as Html.Style)
            .attrs({
              id: wrapper.ctx.inputId,
              "aria-describedby": wrapper.ctx.describedBy,
              "aria-label": props["aria-label"],
              form: props.form,
              "aria-invalid": present(props.error) ? "true" : undefined,
              spellcheck: props.spellCheck ? "true" : "false",
              placeholder: props.placeholder,
              maxlength: props.maxLength === undefined ? undefined : String(props.maxLength),
              autofocus: props.autoFocus ? "" : undefined,
              ...props.fieldAttrs,
              disabled: disabled ? "" : undefined,
              required: required ? "" : undefined,
              readonly: readOnly || props.mode === "static" ? "" : undefined,
              rows: singleLine ? undefined : String(props.minRows ?? 1),
              role: singleLine ? "combobox" : undefined,
              "aria-autocomplete": interactive ? "list" : undefined,
              "aria-haspopup": interactive ? "listbox" : undefined,
              "aria-expanded": singleLine ? String(mentionsState.opened) : undefined,
              "data-mantine-stop-propagation": mentionsState.opened || mentionsState.inlineItem !== undefined ? "true" : undefined
            })
            .value(plainText)
          const highlighterStyles = getStyles("highlighter")
          const highlighter = mentionsState.highlighter(
            h.div.class(highlighterStyles.className).style(highlighterStyles.style as Html.Style).attrs({
              "data-interactive": props.renderMention !== undefined && interactive ? "true" : undefined,
              "aria-hidden": "true"
            })
          ).children(
            mentionsState.segments.map((segment) => {
              if (segment.type === "text") return segment.text
              const styles = getStyles("highlight", { className: segment.className, style: segment.style })
              return h.span.class(styles.className).style(styles.style as Html.Style).attrs({
                role: "presentation",
                "data-trigger": segment.trigger,
                "data-mention-selection": segment.selectionState ?? undefined
              }).children(
                props.renderMention
                  ? props.renderMention({
                    id: segment.id,
                    display: segment.display,
                    trigger: segment.trigger,
                    selectionState: segment.selectionState
                  })
                  : segment.text
              )
            }),
            plainText.endsWith("\n") ? " " : null
          )
          const inline = mentionsState.inlineItem !== undefined && query !== null
            ? (() => {
              const root = getStyles("inlineSuggestion")
              const prefix = getStyles("inlineSuggestionPrefix")
              const text = getStyles("inlineSuggestionText")
              return h.div.class(root.className).style(root.style as Html.Style).attr("aria-hidden", "true").children(
                h.span.class(prefix.className).style(prefix.style as Html.Style).children(plainText.slice(0, query.queryEnd)),
                h.span.class(text.className).style(text.style as Html.Style).children(mentionsState.inlineCompletion)
              )
            })()
            : null
          const caret = mentionsState.caret
          const caretAnchor = caretMode
            ? ComboboxDropdownTarget(
              combobox,
              h.div.class(MentionsClasses.caretAnchor).style(
                caret === null
                  ? { top: "0", left: "0" }
                  : { top: `${caret.top}px`, left: `${caret.left}px`, height: `${caret.height}px` }
              ).attr("aria-hidden", "true")
            )
            : null
          const controlBox = h.div.class(MentionsClasses.control).attr("data-single-line", singleLine ? "true" : undefined).style({
            "--mentions-min-rows": String(props.minRows ?? 1),
            ...(props.maxRows === undefined ? {} : { "--mentions-max-rows": String(props.maxRows) })
          } as Html.Style).children(highlighter, control, inline, caretAnchor)
          const box = h.div.children(controlBox)
          const frame = renderInputFrame(h, box as any, {
            ...props,
            size,
            multiline: !singleLine,
            withAria: false,
            pointer: props.pointer ?? false
          } as any, {
            staticSelector: "Mentions",
            ctx: wrapper.ctx,
            mod: { multiline: true },
            fieldAttrs: { "data-no-overflow": "true" }
          })
          const root = wrapper.render(frame as any)
          const options = (() => {
            if (query === null || props.suggestionsDisplay !== "overlay") return null
            const empty = (content: View.Input<Msg>) => {
              const styles = getStyles("nothingFound")
              return ComboboxEmpty(combobox, { className: styles.className, style: styles.style as Html.Style }).children(content)
            }
            if (queryState.error) return empty(activeSource?.props.renderError?.(query.query, queryState.error) ?? props.errorMessage)
            if (queryState.loading) return empty(props.loadingMessage)
            if (queryState.items.length === 0) {
              const content = activeSource?.props.renderEmpty?.(query.query) ?? props.nothingFoundMessage
              return present(content) ? empty(content) : null
            }
            return queryState.items.map((item, index) =>
              mentionsState.option(
                ComboboxOption(combobox, {
                  value: item.id,
                  mod: { "combobox-selected": mentionsState.highlighted === item.id }
                }),
                item.id
              ).children(
                activeSource?.props.renderSuggestion?.({
                  item,
                  query: query.query,
                  highlighted: mentionsState.highlighted === item.id,
                  index
                }) ?? item.display ?? item.id
              )
            )
          })()
          const dropdown = ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox, { "aria-label": props.a11ySuggestionsListLabel }).children(
              ScrollAreaAutosize(h, {
                theme,
                mah: props.maxDropdownHeight ?? 220,
                type: "scroll",
                scrollbars: "y",
                unstyled,
                children: options as any
              })
            )
          )
          return [
            caretMode ? root : ComboboxDropdownTarget(combobox, root),
            props.name
              ? h.input.attrs({ type: "hidden", name: props.name, form: props.form, value: walk.value, disabled: disabled ? "" : undefined })
              : null,
            dropdown
          ]
        }
      })
    }
  })
}
