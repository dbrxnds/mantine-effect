/**
 * MaskInput — Mantine `MaskInput` (and `useMask` from `@mantine/hooks`) on
 * Effect UI.
 *
 * Upstream: `@mantine/core/components/MaskInput` (Mantine 9): `InputBase`
 * with an `<input>` and the `MaskInput` static selector, driven by
 * `useMask`. Same DOM, classes, ids, ARIA wiring and CSS variables (see
 * `Input.ts`).
 *
 * The value is controlled: `value` is the masked text the field shows (with
 * the slot characters while it's focused, or always with
 * `alwaysShowMask`), and `onChange(value, { rawValue, completed })` reports
 * each change, as `useMask`'s masked value, `onChangeRaw` and `onComplete`
 * (`completed` is true for the change that fills the last required slot).
 * A `value` that isn't masked yet (`"5551234567"`) shows masked.
 *
 *   MaskInput(h, { label: "Phone", mask: "(999) 999-9999", value: model.phone,
 *     onChange: (phone, { rawValue }) => Msg.UpdatedPhone({ phone, digits: rawValue }) })
 *
 * Masks: `9` a digit, `a` a letter, `A` an upper-case letter, `*` a letter
 * or digit, `#` a digit or sign, `\` escapes, `?` makes the rest optional;
 * or a list of literals and RegExps. `tokens`, `modify`, `transform`,
 * `slotChar`, `separate`, `showMaskOnFocus` and `autoClear` are `useMask`'s.
 *
 * `useMask` works on the DOM node, and so does the port: the
 * `TrackMaskInput` mount on the field handles typing, Backspace/Delete,
 * the arrows over literals, paste, undo/redo (Ctrl/Cmd+Z, Shift+Z, Y), the
 * caret, and showing the slots on focus, and reports each change. A scene
 * of a component that renders an interactive MaskInput acknowledges it with
 * `expectMount(TrackMaskInput({ ... }))`; `formatMask`, `unformatMask`,
 * `isMaskComplete` and `generatePattern` are the hook's helpers.
 *
 * Declared divergences: State ownership (1): `value` is the controlled
 * masked text, so showing or hiding the slots on focus and blur sends
 * `onChange` too (in Mantine the hook's own state changes); no `ref` or
 * `resetRef` (set `value` to `""`); `onChangeRaw` and `onComplete` are
 * `onChange`'s details (one event, one message). Mantine passes
 * `beforeMaskedStateChange` to `useMask`, which never calls it; it isn't
 * offered. Mantine's own bugs (4): `useMask`'s key and paste handlers edit
 * a `readOnly` field; the port's shows the slots on focus but takes no
 * edit. Those of `Input.ts` too.
 */
import { Mount } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { type InputBaseOptions, renderInputBase, textFieldAttrs, useInputProps } from "./Input.ts"

export type { InputBaseSelector as MaskInputSelector } from "./Input.ts"

export type MaskPattern = string | ReadonlyArray<string | RegExp>

/** `useMask`'s options. */
export interface MaskOptions {
  /** A mask string, or a list of literals and RegExps (one per slot). */
  readonly mask: MaskPattern
  /** Adds or replaces mask characters. */
  readonly tokens?: Readonly<Record<string, RegExp>> | undefined
  /** Overrides mask options from the raw value, on every change. */
  readonly modify?: ((value: string) => Partial<Pick<MaskOptions, "mask" | "tokens" | "slotChar" | "separate">> | undefined) | undefined
  readonly separate?: boolean | undefined
  /** Shown in unfilled slots, `"_"` by default; one per slot when longer. `null` or `""` shows none. */
  readonly slotChar?: string | null | undefined
  /** Shows the mask even when the field is empty and unfocused. */
  readonly alwaysShowMask?: boolean | undefined
  /** Shows the mask on focus. Default `true`. */
  readonly showMaskOnFocus?: boolean | undefined
  /** Transforms each character before it's checked and inserted. */
  readonly transform?: ((char: string) => string) | undefined
  /** Clears the value on blur when the mask is incomplete. */
  readonly autoClear?: boolean | undefined
}

export interface MaskInputChangeDetails {
  /** The value without the mask's literals. */
  readonly rawValue: string
  /** This change filled every required slot (Mantine's `onComplete`). */
  readonly completed: boolean
}

export interface MaskInputOptions<Msg>
  extends Omit<InputBaseOptions<Msg>, "component" | "children" | "onChange">, MaskOptions
{
  readonly onChange?: ((value: string, details: MaskInputChangeDetails) => NoInfer<Msg> | undefined) | undefined
}

// ---------------------------------------------------------------------------
// useMask's helpers
// ---------------------------------------------------------------------------

const DEFAULT_TOKENS: Readonly<Record<string, RegExp>> = {
  "9": /[0-9]/,
  a: /[A-Za-z]/,
  A: /[A-Z]/,
  "*": /[A-Za-z0-9]/,
  "#": /[+\-0-9]/
}

interface Slot {
  readonly type: "token" | "literal"
  readonly char: string
  readonly pattern?: RegExp | undefined
  readonly optional?: boolean | undefined
}

const parseMask = (mask: MaskPattern, tokens: Readonly<Record<string, RegExp>>): Array<Slot> => {
  if (typeof mask !== "string") {
    return mask.map((item) =>
      item instanceof RegExp ? { type: "token", char: "_", pattern: item } : { type: "literal", char: item }
    )
  }
  const slots: Array<Slot> = []
  let optional = false
  for (let i = 0; i < mask.length; i++) {
    const char = mask[i]!
    if (char === "\\" && i + 1 < mask.length) {
      i++
      slots.push({ type: "literal", char: mask[i]! })
      continue
    }
    if (char === "?") {
      optional = true
      continue
    }
    if (tokens[char]) slots.push({ type: "token", char, pattern: tokens[char], optional })
    else slots.push({ type: "literal", char, optional })
  }
  return slots
}

const getSlotChar = (option: string | null | undefined, index: number) => {
  if (option === null || option === "" || option === undefined) return ""
  if (option.length > 1) return option[index] || "_"
  return option
}

const applyMaskToRaw = (raw: string, slots: ReadonlyArray<Slot>, transform?: (char: string) => string) => {
  let result = ""
  let rawIndex = 0
  for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
    const slot = slots[slotIndex]!
    if (slot.type === "literal") result += slot.char
    else if (rawIndex < raw.length) {
      const ch = transform ? transform(raw[rawIndex]!) : raw[rawIndex]!
      if (slot.pattern && slot.pattern.test(ch)) {
        result += ch
        rawIndex++
      } else {
        rawIndex++
        slotIndex--
      }
    } else break
  }
  return result
}

const buildDisplayValue = (
  value: string,
  slots: ReadonlyArray<Slot>,
  slotChar: string | null | undefined,
  showSlots: boolean
) => {
  if (!showSlots) return value
  let display = value
  for (let i = value.length; i < slots.length; i++) {
    const slot = slots[i]!
    if (slot.type === "literal") display += slot.char
    else {
      const sc = getSlotChar(slotChar, i)
      if (!sc) break
      display += sc
    }
  }
  return display
}

const extractRaw = (masked: string, slots: ReadonlyArray<Slot>) => {
  let raw = ""
  for (let i = 0; i < masked.length && i < slots.length; i++) if (slots[i]!.type === "token") raw += masked[i]
  return raw
}

const checkComplete = (masked: string, slots: ReadonlyArray<Slot>) => {
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i]!
    if (slot.type === "token" && !slot.optional) {
      if (i >= masked.length) return false
      if (!slot.pattern!.test(masked[i]!)) return false
    }
  }
  return true
}

const findNextTokenIndex = (slots: ReadonlyArray<Slot>, from: number) => {
  for (let i = from; i < slots.length; i++) if (slots[i]!.type === "token") return i
  return slots.length
}

const findPrevTokenIndex = (slots: ReadonlyArray<Slot>, from: number) => {
  for (let i = from; i >= 0; i--) if (slots[i]!.type === "token") return i
  return -1
}

const findNextEditablePosition = (from: number, slots: ReadonlyArray<Slot>, value: string) => {
  let pos = from
  while (pos < slots.length && pos < value.length && slots[pos] && slots[pos]!.type === "literal") pos++
  return pos
}

const processInput = (input: string, slots: ReadonlyArray<Slot>, transform?: (char: string) => string) => {
  let result = ""
  let inputIndex = 0
  for (let slotIndex = 0; slotIndex < slots.length && inputIndex <= input.length; slotIndex++) {
    const slot = slots[slotIndex]!
    if (slot.type === "literal") {
      result += slot.char
      if (inputIndex < input.length && input[inputIndex] === slot.char) inputIndex++
      continue
    }
    if (inputIndex >= input.length) break
    while (inputIndex < input.length) {
      const ch = transform ? transform(input[inputIndex]!) : input[inputIndex]!
      inputIndex++
      if (slot.pattern!.test(ch)) {
        result += ch
        break
      }
    }
    if (result.length <= slotIndex) break
  }
  return result
}

const resolveOptions = (options: MaskOptions, rawValue: string) => {
  const tokens: Record<string, RegExp> = { ...DEFAULT_TOKENS, ...options.tokens }
  let mask = options.mask
  let slotChar = options.slotChar === undefined ? "_" : options.slotChar
  let separate = options.separate ?? false
  const overrides = options.modify?.(rawValue)
  if (overrides) {
    if (overrides.mask !== undefined) mask = overrides.mask
    if (overrides.tokens !== undefined) Object.assign(tokens, overrides.tokens)
    if (overrides.slotChar !== undefined) slotChar = overrides.slotChar
    if (overrides.separate !== undefined) separate = overrides.separate
  }
  return { slots: parseMask(mask, tokens), slotChar, separate, tokens, transform: options.transform }
}

/** `@mantine/hooks`'s `formatMask`: a raw value, masked. */
export const formatMask = (raw: string, options: MaskOptions): string => {
  const { slots, transform } = resolveOptions(options, raw)
  return applyMaskToRaw(raw, slots, transform)
}

/** `@mantine/hooks`'s `unformatMask`: a masked value without its literals. */
export const unformatMask = (masked: string, options: MaskOptions): string =>
  extractRaw(masked, resolveOptions(options, "").slots)

/** `@mantine/hooks`'s `isMaskComplete`. */
export const isMaskComplete = (masked: string, options: MaskOptions): boolean =>
  checkComplete(masked, resolveOptions(options, "").slots)

/** `@mantine/hooks`'s `generatePattern`: a RegExp source matching the mask. */
export const generatePattern = (mode: "full" | "full-inexact", options: MaskOptions): string => {
  let pattern = ""
  for (const slot of resolveOptions(options, "").slots) {
    if (slot.type === "literal") pattern += slot.char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    else {
      const src = slot.pattern!.source
      pattern += mode === "full-inexact" ? (slot.optional ? `${src}?` : src) : slot.optional ? `(${src})?` : `(${src})`
    }
  }
  return pattern
}

/** What a masked value looks like and holds, as `useMask` processes a value it didn't write. */
const processValue = (value: string, options: MaskOptions) => {
  const initial = resolveOptions(options, "")
  const firstPass = processInput(value, initial.slots, initial.transform)
  const resolved = resolveOptions(options, extractRaw(firstPass, initial.slots))
  const processed = processInput(value, resolved.slots, initial.transform)
  return { processed, raw: extractRaw(processed, resolved.slots), slots: resolved.slots, slotChar: resolved.slotChar }
}

/**
 * The text the field shows for a controlled value: the value itself when
 * it's already masked (with or without the slots), else the value masked as
 * `useMask` masks a value it finds in the field.
 */
export const maskInputDisplay = (value: string, options: MaskOptions): string => {
  const { processed, slots, slotChar } = processValue(value, options)
  if (value === "") {
    return options.alwaysShowMask ? buildDisplayValue("", resolveOptions(options, "").slots, slotChar, true) : ""
  }
  if (value === processed || value === buildDisplayValue(processed, slots, slotChar, true)) return value
  // The hook's own text: what was typed, then the slots and literals after
  // it. Processing it again would read a literal or slot character a token
  // accepts (`"__9__"` of `"HH\\9HH"`) as typed.
  for (let typed = value.length - 1; typed >= 0; typed--) {
    const prefix = value.slice(0, typed)
    const own = processValue(prefix, options)
    if (own.processed === prefix && buildDisplayValue(prefix, own.slots, own.slotChar, true) === value) return value
  }
  const showOnFocus = options.showMaskOnFocus !== false
  return buildDisplayValue(processed, slots, slotChar, options.alwaysShowMask === true && (showOnFocus || processed.length > 0))
}

// ---------------------------------------------------------------------------
// The field's mount
// ---------------------------------------------------------------------------

/** What `TrackMaskInput` reports: the new masked value, its raw value and whether it just completed. */
export interface MaskInputMountResult {
  readonly value: string
  readonly rawValue: string
  readonly completed: boolean
}

const MAX_UNDO_HISTORY = 100

/**
 * `useMask` on the field: handles keys, input, paste, focus and blur, keeps
 * the caret and the undo history, and reports each change of the masked
 * value. Its args are the mask options (`options`, compared by identity)
 * and the value the view rendered.
 */
export const TrackMaskInput = Mount.makeStream(
  "TrackMaskInput",
  { args: { value: Schema.String, options: Schema.Any, readOnly: Schema.optional(Schema.Boolean) } },
  (node: HTMLInputElement, args, changes) =>
    Stream.callback<MaskInputMountResult>((queue) =>
      Effect.gen(function*() {
        let opts = args.options as MaskOptions
        let readOnly = args.readOnly === true
        const document = node.ownerDocument
        const view = document.defaultView
        let processedRef = ""
        let displayRef = ""
        let rawRef = ""
        let wasComplete = false
        let focused = false
        let undo: Array<{ rawValue: string; selectionStart: number }> = []
        let redo: Array<{ rawValue: string; selectionStart: number }> = []

        const applyValue = (next: {
          readonly reprocessed: string
          readonly newRaw: string
          readonly displayValue: string
          readonly slots: ReadonlyArray<Slot>
          readonly cursorPos?: number | undefined
          readonly notify: boolean
        }) => {
          processedRef = next.reprocessed
          const changed = displayRef !== next.displayValue
          displayRef = next.displayValue
          rawRef = next.newRaw
          node.value = next.displayValue
          if (next.cursorPos !== undefined && document.activeElement === node) {
            const pos = Math.min(next.cursorPos, next.reprocessed.length)
            node.setSelectionRange(pos, pos)
          }
          const complete = checkComplete(next.reprocessed, next.slots)
          const completed = next.notify && complete && !wasComplete
          wasComplete = complete
          if (next.notify || changed) {
            Queue.offerUnsafe(queue, { value: next.displayValue, rawValue: next.newRaw, completed })
          }
        }
        const showDisplay = (display: string) => {
          const changed = displayRef !== display
          node.value = display
          displayRef = display
          if (changed) Queue.offerUnsafe(queue, { value: display, rawValue: rawRef, completed: false })
        }
        const updateValue = (newMasked: string, cursorPos?: number) => {
          const base = resolveOptions(opts, "")
          const { slots } = resolveOptions(opts, extractRaw(newMasked, base.slots))
          const resolved = resolveOptions(opts, extractRaw(newMasked, slots))
          const reprocessed = processInput(newMasked, resolved.slots)
          const newRaw = extractRaw(reprocessed, resolved.slots)
          const showSlots = opts.alwaysShowMask === true || focused
          const showOnFocus = opts.showMaskOnFocus !== false
          const displayValue = buildDisplayValue(
            reprocessed,
            resolved.slots,
            resolved.slotChar,
            showSlots && (showOnFocus || reprocessed.length > 0)
          )
          applyValue({ reprocessed, newRaw, displayValue, slots: resolved.slots, cursorPos, notify: true })
        }
        const initialize = (value: string) => {
          if (!value) {
            processedRef = ""
            rawRef = ""
            wasComplete = false
            displayRef = value
            if (opts.alwaysShowMask) {
              const { slots, slotChar } = resolveOptions(opts, "")
              showDisplay(buildDisplayValue("", slots, slotChar, true))
            }
            return
          }
          const { processed, raw, slots, slotChar } = processValue(value, opts)
          const showOnFocus = opts.showMaskOnFocus !== false
          const showSlots = opts.alwaysShowMask === true || focused
          processedRef = processed
          rawRef = raw
          wasComplete = checkComplete(processed, slots)
          displayRef = value
          const display = buildDisplayValue(processed, slots, slotChar, showSlots && (showOnFocus || processed.length > 0))
          if (display !== value) showDisplay(display)
        }
        const pushUndo = () => {
          const state = { rawValue: rawRef, selectionStart: node.selectionStart ?? rawRef.length }
          const top = undo[undo.length - 1]
          if (top && top.rawValue === state.rawValue && top.selectionStart === state.selectionStart) return
          undo.push(state)
          if (undo.length > MAX_UNDO_HISTORY) undo.shift()
          redo = []
        }
        const applyHistory = (target: { rawValue: string; selectionStart: number }) => {
          const { slots, transform } = resolveOptions(opts, target.rawValue)
          updateValue(applyMaskToRaw(target.rawValue, slots, transform), target.selectionStart)
        }
        const clampCursor = () => {
          const start = node.selectionStart ?? 0
          if (start !== (node.selectionEnd ?? 0)) return
          const { slots } = resolveOptions(opts, "")
          const endPos = processedRef.length > 0
            ? findNextEditablePosition(processedRef.length, slots, processedRef)
            : findNextTokenIndex(slots, 0)
          const startPos = findNextTokenIndex(slots, 0)
          if (start > endPos || start < startPos) node.setSelectionRange(endPos, endPos)
        }

        const onInput = () => {
          const { slots, transform } = resolveOptions(opts, "")
          const prev = displayRef
          const curr = node.value
          let prefix = 0
          const maxPrefix = Math.min(prev.length, curr.length)
          while (prefix < maxPrefix && prev[prefix] === curr[prefix]) prefix++
          let suffix = 0
          const maxSuffix = Math.min(prev.length - prefix, curr.length - prefix)
          while (suffix < maxSuffix && prev[prev.length - 1 - suffix] === curr[curr.length - 1 - suffix]) suffix++
          const inserted = curr.slice(prefix, curr.length - suffix)
          const removedEnd = prev.length - suffix
          const beforeRaw = extractRaw(prev.slice(0, prefix), slots.slice(0, prefix))
          const afterRaw = extractRaw(prev.slice(removedEnd), slots.slice(removedEnd))
          const reformatted = applyMaskToRaw(beforeRaw + inserted + afterRaw, slots, transform)
          const maskedPrefix = applyMaskToRaw(beforeRaw + inserted, slots, transform)
          if (reformatted !== prev) pushUndo()
          updateValue(reformatted, maskedPrefix.length)
        }
        const onFocus = () => {
          focused = true
          const { slots, slotChar } = resolveOptions(opts, "")
          if (opts.showMaskOnFocus !== false || opts.alwaysShowMask) {
            showDisplay(buildDisplayValue(processedRef, slots, slotChar, true))
          }
          view?.requestAnimationFrame(() => {
            if (node === document.activeElement) clampCursor()
          })
        }
        const onMouseUp = () => {
          if (node === document.activeElement) clampCursor()
        }
        const onMouseDown = () => {
          view?.requestAnimationFrame(() => {
            if (node !== document.activeElement) return
            const start = node.selectionStart ?? 0
            if (start !== (node.selectionEnd ?? 0)) return
            const { slots } = resolveOptions(opts, "")
            const endPos = processedRef.length > 0
              ? findNextEditablePosition(processedRef.length, slots, processedRef)
              : findNextTokenIndex(slots, 0)
            if (start > endPos) node.setSelectionRange(endPos, endPos)
          })
        }
        const onBlur = () => {
          focused = false
          const { slots, slotChar } = resolveOptions(opts, rawRef)
          const expected = buildDisplayValue(processedRef, slots, slotChar, true)
          const processed = node.value === expected ? processedRef : processInput(node.value, slots)
          const complete = checkComplete(processed, slots)
          const clear = (display: string) => {
            processedRef = ""
            rawRef = ""
            wasComplete = false
            node.value = display
            displayRef = display
            Queue.offerUnsafe(queue, { value: display, rawValue: "", completed: false })
          }
          if (opts.autoClear && !complete && processed.length > 0) {
            clear(opts.alwaysShowMask ? buildDisplayValue("", slots, slotChar, true) : "")
            return
          }
          if (!opts.alwaysShowMask && !complete) {
            if (extractRaw(processed, slots).length === 0) {
              clear("")
              return
            }
            showDisplay(buildDisplayValue(processed, slots, slotChar, false))
          }
        }
        const onKeyDown = (event: KeyboardEvent) => {
          // A read-only field still shows its slots on focus, as Mantine's, but
          // takes no edit (Mantine's keydown handler edits it anyway).
          if (typeof event.key !== "string" || readOnly) return
          const { slots, slotChar: _slotChar, transform } = resolveOptions(opts, rawRef)
          const start = node.selectionStart ?? 0
          const end = node.selectionEnd ?? 0
          const processed = processedRef
          const modifier = event.metaKey || (event.ctrlKey && !event.altKey)
          const key = event.key.toLowerCase()
          if (modifier && key === "z" && !event.shiftKey) {
            event.preventDefault()
            const prev = undo.pop()
            if (!prev) return
            redo.push({ rawValue: rawRef, selectionStart: node.selectionStart ?? 0 })
            applyHistory(prev)
            return
          }
          if (modifier && ((key === "z" && event.shiftKey) || (key === "y" && !event.shiftKey))) {
            event.preventDefault()
            const next = redo.pop()
            if (!next) return
            undo.push({ rawValue: rawRef, selectionStart: node.selectionStart ?? 0 })
            applyHistory(next)
            return
          }
          if (event.key === "Backspace") {
            event.preventDefault()
            if (event.metaKey || (event.ctrlKey && !event.altKey)) {
              const clampedStart = Math.min(start, processed.length)
              const value = applyMaskToRaw(
                extractRaw(processed.slice(clampedStart), slots.slice(clampedStart)),
                slots,
                transform
              )
              pushUndo()
              updateValue(value, 0)
              return
            }
            if (start !== end) {
              const clampedEnd = Math.min(end, processed.length)
              const afterRaw = extractRaw(processed.slice(clampedEnd), slots.slice(clampedEnd))
              const value = applyMaskToRaw(extractRaw(processed.slice(0, start), slots) + afterRaw, slots, transform)
              pushUndo()
              updateValue(value, start)
              return
            }
            if (start === 0) return
            let deletePos = start - 1
            while (deletePos >= 0 && slots[deletePos] && slots[deletePos]!.type === "literal") deletePos--
            if (deletePos < 0) return
            const value = applyMaskToRaw(
              extractRaw(processed.slice(0, deletePos), slots.slice(0, deletePos)) +
                extractRaw(processed.slice(deletePos + 1), slots.slice(deletePos + 1)),
              slots,
              transform
            )
            pushUndo()
            updateValue(value, deletePos)
          } else if (event.key === "Delete") {
            event.preventDefault()
            if (start !== end) {
              const clampedEnd = Math.min(end, processed.length)
              const afterRaw = extractRaw(processed.slice(clampedEnd), slots.slice(clampedEnd))
              const value = applyMaskToRaw(extractRaw(processed.slice(0, start), slots) + afterRaw, slots, transform)
              pushUndo()
              updateValue(value, start)
              return
            }
            let deletePos = start
            while (deletePos < slots.length && slots[deletePos] && slots[deletePos]!.type === "literal") deletePos++
            if (deletePos >= processed.length) return
            const value = applyMaskToRaw(
              extractRaw(processed.slice(0, start), slots.slice(0, start)) +
                extractRaw(processed.slice(deletePos + 1), slots.slice(deletePos + 1)),
              slots,
              transform
            )
            pushUndo()
            updateValue(value, start)
          } else if (event.key === "ArrowRight" && !event.shiftKey) {
            const nextPos = findNextEditablePosition(start + 1, slots, node.value)
            if (nextPos !== start + 1) {
              event.preventDefault()
              node.setSelectionRange(nextPos, nextPos)
            }
          } else if (event.key === "ArrowLeft" && !event.shiftKey) {
            if (start > 0) {
              const prevToken = findPrevTokenIndex(slots, start - 1)
              if (prevToken >= 0 && prevToken !== start - 1) {
                event.preventDefault()
                node.setSelectionRange(prevToken + 1, prevToken + 1)
              }
            }
          } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault()
            let insertPos = Math.min(start, processed.length)
            while (insertPos < slots.length && slots[insertPos] && slots[insertPos]!.type === "literal") insertPos++
            if (insertPos >= slots.length) return
            const slot = slots[insertPos]!
            const ch = transform ? transform(event.key) : event.key
            if (!slot.pattern!.test(ch)) return
            const beforeRaw = extractRaw(processed.slice(0, insertPos), slots.slice(0, insertPos))
            const afterRaw = start < end
              ? extractRaw(processed.slice(Math.min(end, processed.length)), slots.slice(Math.min(end, processed.length)))
              : extractRaw(processed.slice(insertPos), slots.slice(insertPos))
            const value = applyMaskToRaw(beforeRaw + ch + afterRaw, slots, transform)
            pushUndo()
            updateValue(value, findNextEditablePosition(insertPos + 1, slots, value))
          }
        }
        const onPaste = (event: ClipboardEvent) => {
          event.preventDefault()
          if (readOnly) return
          const pasted = event.clipboardData?.getData("text") ?? ""
          const start = node.selectionStart ?? 0
          const end = node.selectionEnd ?? 0
          const processed = processedRef
          const { slots, transform } = resolveOptions(opts, "")
          const clampedStart = Math.min(start, processed.length)
          const clampedEnd = Math.min(end, processed.length)
          const beforeRaw = extractRaw(processed.slice(0, clampedStart), slots.slice(0, clampedStart))
          const afterRaw = extractRaw(processed.slice(clampedEnd), slots.slice(clampedEnd))
          pushUndo()
          updateValue(applyMaskToRaw(beforeRaw + pasted + afterRaw, slots, transform))
          const maskedPrefix = applyMaskToRaw(beforeRaw + pasted, slots, transform)
          const pos = Math.min(maskedPrefix.length, slots.length)
          if (node === document.activeElement) node.setSelectionRange(pos, pos)
        }

        initialize(node.value)
        node.addEventListener("input", onInput)
        node.addEventListener("focus", onFocus)
        node.addEventListener("blur", onBlur)
        node.addEventListener("mousedown", onMouseDown)
        node.addEventListener("mouseup", onMouseUp)
        node.addEventListener("keydown", onKeyDown)
        node.addEventListener("paste", onPaste)
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            node.removeEventListener("input", onInput)
            node.removeEventListener("focus", onFocus)
            node.removeEventListener("blur", onBlur)
            node.removeEventListener("mousedown", onMouseDown)
            node.removeEventListener("mouseup", onMouseUp)
            node.removeEventListener("keydown", onKeyDown)
            node.removeEventListener("paste", onPaste)
          })
        )
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            opts = next.options as MaskOptions
            readOnly = next.readOnly === true
            // A value the hook didn't write (the caller reset or replaced it).
            if (next.value !== displayRef) {
              initialize(next.value)
              undo = []
              redo = []
            }
          })).pipe(Effect.forkScoped)
      })
    )
)

export const MaskInput = <Msg>(h: Html.H<Msg>, options: MaskInputOptions<Msg>) => {
  const outer = useInputProps("MaskInput", null, options)
  const props = useInputProps("InputBase", { withAria: true, size: "sm" } as Partial<MaskInputOptions<Msg>>, outer)
  const maskOptions: MaskOptions = {
    mask: props.mask,
    tokens: props.tokens,
    modify: props.modify,
    separate: props.separate,
    slotChar: props.slotChar,
    alwaysShowMask: props.alwaysShowMask,
    showMaskOnFocus: props.showMaskOnFocus,
    transform: props.transform,
    autoClear: props.autoClear
  }
  const value = props.value ?? ""
  const shown = maskInputDisplay(value, maskOptions)
  // Without a value the field is left alone until the mount masks it, as Mantine's.
  let field: any = props.value === undefined ? h.input : h.input.value(shown)
  const onChange = props.onChange
  if (!props.disabled && onChange !== undefined) {
    field = field.onMount(
      TrackMaskInput(props.readOnly ? { value: shown, options: maskOptions, readOnly: true } : { value: shown, options: maskOptions }).pipe(
        Mount.map((result: MaskInputMountResult) =>
          onChange(result.value, { rawValue: result.rawValue, completed: result.completed })
        )
      )
    )
  }
  if (!props.disabled) {
    if (props.onFocus !== undefined) field = field.on("focus", props.onFocus)
    if (props.onBlur !== undefined) field = field.on("blur", props.onBlur)
  }
  return renderInputBase(h, field, { ...props, value: undefined, onChange: undefined }, {
    staticSelector: "MaskInput",
    fieldAttrs: textFieldAttrs({ ...props, value: undefined })
  }).root
}
