'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SearchableOption } from '@/lib/constants/education'

export interface SearchableComboboxProps {
  id?: string
  name?: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  options: SearchableOption[]
  placeholder?: string
  emptyMessage?: string
  allowCustom?: boolean
  otherOptionLabel?: string
  otherPlaceholder?: string
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}

function getOptionLabel(option: SearchableOption): string {
  return option.label ?? option.value
}

function matchesOption(option: SearchableOption, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true

  const haystack = [
    option.value,
    option.label ?? '',
    option.description ?? '',
    ...(option.keywords ?? []),
  ]
    .join(' ')
    .toLowerCase()

  return tokens.every((token) => haystack.includes(token))
}

export function SearchableCombobox({
  id,
  name,
  value,
  onChange,
  onBlur,
  options,
  placeholder = 'Search or select...',
  emptyMessage = 'No matching options found',
  allowCustom = false,
  otherOptionLabel,
  otherPlaceholder = 'Type a custom value...',
  disabled = false,
  className,
  'aria-invalid': ariaInvalid,
}: SearchableComboboxProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const listboxId = `${generatedId}-listbox`

  const containerRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listboxRef = React.useRef<HTMLDivElement>(null)

  const [isOpen, setIsOpen] = React.useState(false)
  const [isFiltering, setIsFiltering] = React.useState(false)
  const [isOtherMode, setIsOtherMode] = React.useState(false)
  const [inputValue, setInputValue] = React.useState(value)
  const [highlightedIndex, setHighlightedIndex] = React.useState(0)
  const [popupStyle, setPopupStyle] = React.useState<React.CSSProperties>({})

  // Sync external value changes when not actively typing
  React.useEffect(() => {
    if (!isFiltering) {
      setInputValue(value)
    }
  }, [value, isFiltering])

  const filteredOptions = React.useMemo(() => {
    if (!isFiltering) return options
    return options.filter((option) => matchesOption(option, inputValue))
  }, [options, isFiltering, inputValue])

  const trimmedQuery = inputValue.trim()
  const hasExactMatch = React.useMemo(() => {
    if (!trimmedQuery) return true
    const lower = trimmedQuery.toLowerCase()
    return options.some(
      (option) =>
        option.value.toLowerCase() === lower || getOptionLabel(option).toLowerCase() === lower,
    )
  }, [options, trimmedQuery])

  const showOtherOption = Boolean(allowCustom && otherOptionLabel)
  const isAutoOther = Boolean(
    showOtherOption && isFiltering && trimmedQuery.length > 0 && filteredOptions.length === 0,
  )
  const showCustomOption =
    allowCustom && !showOtherOption && isFiltering && trimmedQuery.length > 0 && !hasExactMatch
  const totalSelectableCount =
    filteredOptions.length + (showCustomOption ? 1 : 0) + (showOtherOption ? 1 : 0)

  React.useEffect(() => {
    if (!isOpen) return
    setHighlightedIndex(0)
  }, [isOpen, inputValue])

  React.useEffect(() => {
    if (!isOpen) return
    document
      .getElementById(`${listboxId}-option-${highlightedIndex}`)
      ?.scrollIntoView?.({ block: 'nearest' })
  }, [isOpen, highlightedIndex, listboxId])

  const updatePosition = React.useCallback(() => {
    const el = containerRef.current
    if (!el) return

    const rect = el.getBoundingClientRect()
    const maxDropdownHeight = 240
    const spaceBelow = window.innerHeight - rect.bottom
    const openUpward = spaceBelow < maxDropdownHeight && rect.top > spaceBelow

    setPopupStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 60,
      ...(openUpward ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
    })
  }, [])

  React.useEffect(() => {
    if (!isOpen) return
    updatePosition()

    const handleScrollOrResize = () => updatePosition()
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)

    return () => {
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [isOpen, updatePosition])

  const commitAndClose = React.useCallback(
    (nextValue: string) => {
      setIsFiltering(false)
      setIsOtherMode(false)
      setIsOpen(false)
      setInputValue(nextValue)
      if (nextValue !== value) {
        onChange(nextValue)
      }
    },
    [onChange, value],
  )

  const handleSelectOther = () => {
    setIsOtherMode(true)
    setIsFiltering(true)
    setIsOpen(false)
    setInputValue('')
    if (value) {
      onChange('')
    }
    inputRef.current?.focus()
  }

  const finalizeOnClose = React.useCallback(() => {
    if (!isFiltering) {
      setIsOpen(false)
      return
    }

    const trimmed = inputValue.trim()
    if (!trimmed) {
      commitAndClose('')
      return
    }

    const exact = options.find(
      (option) =>
        option.value.toLowerCase() === trimmed.toLowerCase() ||
        getOptionLabel(option).toLowerCase() === trimmed.toLowerCase(),
    )

    if (exact) {
      commitAndClose(exact.value)
      return
    }

    if (allowCustom) {
      commitAndClose(trimmed)
      return
    }

    // Strict mode: revert unrecognized text to last valid value
    setIsFiltering(false)
    setIsOpen(false)
    setInputValue(value)
  }, [allowCustom, commitAndClose, inputValue, isFiltering, options, value])

  React.useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (containerRef.current?.contains(target) || listboxRef.current?.contains(target)) {
        return
      }
      finalizeOnClose()
      onBlur?.()
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, finalizeOnClose, onBlur])

  const handleSelectOption = (selectedValue: string) => {
    commitAndClose(selectedValue)
    inputRef.current?.focus()
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsFiltering(false)
    setIsOtherMode(false)
    setInputValue('')
    onChange('')
    setIsOpen(true)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        return
      }
      if (totalSelectableCount > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalSelectableCount)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        return
      }
      if (totalSelectableCount > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalSelectableCount) % totalSelectableCount)
      }
    } else if (e.key === 'Enter') {
      if (!isOpen) return
      e.preventDefault()

      const customOptionIdx = filteredOptions.length
      const otherOptionIdx = filteredOptions.length + (showCustomOption ? 1 : 0)

      if (highlightedIndex < filteredOptions.length) {
        const option = filteredOptions[highlightedIndex]
        if (option) {
          handleSelectOption(option.value)
        }
      } else if (showCustomOption && highlightedIndex === customOptionIdx) {
        handleSelectOption(trimmedQuery)
      } else if (showOtherOption && highlightedIndex === otherOptionIdx) {
        if (isAutoOther) {
          commitAndClose(trimmedQuery)
        } else {
          handleSelectOther()
        }
      }
    } else if (e.key === 'Escape') {
      if (!isOpen) return
      e.preventDefault()
      setIsFiltering(false)
      setIsOpen(false)
      setInputValue(value)
    } else if (e.key === 'Tab') {
      if (isOpen) {
        finalizeOnClose()
      }
    }
  }

  const activeDescendantId =
    isOpen && totalSelectableCount > 0 ? `${listboxId}-option-${highlightedIndex}` : undefined

  const portalContent =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            style={popupStyle}
            className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-card text-text-main shadow-lg ring-1 ring-black/5"
          >
            <div className="max-h-52 overflow-y-auto p-1">
              {filteredOptions.length === 0 && !showCustomOption ? (
                <div className="px-3 py-2.5 text-xs text-text-muted">
                  {isAutoOther
                    ? `Not in the preset list — using "${trimmedQuery}" as Other.`
                    : emptyMessage}
                </div>
              ) : (
                <>
                  {filteredOptions.map((option, idx) => {
                    const label = getOptionLabel(option)
                    const isSelected = value.toLowerCase() === option.value.toLowerCase()
                    const isHighlighted = idx === highlightedIndex

                    return (
                      <button
                        key={option.value}
                        id={`${listboxId}-option-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleSelectOption(option.value)
                        }}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        className={cn(
                          'flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer',
                          isHighlighted
                            ? 'bg-brand-light text-brand-dark'
                            : 'hover:bg-slate-50 text-text-main',
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium leading-snug">{label}</span>
                          {option.description && (
                            <span className="block text-[11px] text-text-muted leading-tight mt-0.5">
                              {option.description}
                            </span>
                          )}
                        </span>
                        {isSelected && (
                          <Check
                            className="size-4 shrink-0 text-brand-dark mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    )
                  })}

                  {showCustomOption && (
                    <button
                      id={`${listboxId}-option-${filteredOptions.length}`}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        handleSelectOption(trimmedQuery)
                      }}
                      onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer border-t border-border-subtle/60 mt-1 pt-2',
                        highlightedIndex === filteredOptions.length
                          ? 'bg-brand-light text-brand-dark'
                          : 'hover:bg-slate-50 text-text-main',
                      )}
                    >
                      <span className="truncate font-medium">Use &ldquo;{trimmedQuery}&rdquo;</span>
                    </button>
                  )}
                </>
              )}
            </div>

            {showOtherOption && (
              <div className="border-t border-border-subtle bg-slate-50/70 p-1">
                <button
                  id={`${listboxId}-option-${filteredOptions.length + (showCustomOption ? 1 : 0)}`}
                  type="button"
                  role="option"
                  aria-selected={isAutoOther}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    if (isAutoOther) {
                      commitAndClose(trimmedQuery)
                    } else {
                      handleSelectOther()
                    }
                  }}
                  onMouseEnter={() =>
                    setHighlightedIndex(filteredOptions.length + (showCustomOption ? 1 : 0))
                  }
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer',
                    isAutoOther ||
                      highlightedIndex === filteredOptions.length + (showCustomOption ? 1 : 0)
                      ? 'bg-brand-light text-brand-dark'
                      : 'hover:bg-white text-text-main',
                  )}
                >
                  <span className="truncate font-medium">
                    {isAutoOther ? `Other: “${trimmedQuery}”` : otherOptionLabel}
                  </span>
                  {isAutoOther && (
                    <Check className="size-4 shrink-0 text-brand-dark" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 size-3.5 text-text-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendantId}
          aria-invalid={ariaInvalid}
          disabled={disabled}
          value={inputValue}
          placeholder={isOtherMode ? otherPlaceholder : placeholder}
          onFocus={() => {
            if (!disabled && !isOtherMode) {
              setIsOpen(true)
            }
          }}
          onClick={() => {
            if (!disabled && !isOtherMode) {
              setIsOpen(true)
            }
          }}
          onChange={(e) => {
            const nextVal = e.target.value
            setInputValue(nextVal)
            setIsFiltering(true)
            const trimmed = nextVal.trim()

            if (isOtherMode) {
              onChange(trimmed)
              return
            }

            setIsOpen(true)
            if (allowCustom && otherOptionLabel) {
              if (trimmed) {
                const hasMatches = options.some((option) => matchesOption(option, nextVal))
                if (!hasMatches) {
                  onChange(trimmed)
                }
              } else if (value) {
                onChange('')
              }
            }
          }}
          onBlur={(e) => {
            const nextFocused = e.relatedTarget as Node | null
            if (nextFocused && listboxRef.current?.contains(nextFocused)) {
              return
            }
            finalizeOnClose()
            onBlur?.()
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'h-9 w-full min-w-0 rounded-md border border-input bg-transparent pl-9 pr-14 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
            'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
            'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
            className,
          )}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {inputValue && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              className="rounded p-0.5 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle options"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (disabled) return
              if (isOpen) {
                finalizeOnClose()
              } else {
                setIsOtherMode(false)
                setIsFiltering(false)
                setIsOpen(true)
                inputRef.current?.focus()
              }
            }}
            className="rounded p-0.5 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer disabled:pointer-events-none"
          >
            <ChevronDown
              className={cn('size-4 transition-transform duration-150', isOpen && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
      {portalContent}
    </div>
  )
}
