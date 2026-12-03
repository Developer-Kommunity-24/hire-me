'use client'

import * as React from 'react'
import { Bold, Heading2, Italic, List, ListOrdered } from 'lucide-react'
import { cn } from '@/lib/utils'

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let keyIdx = 0

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }

    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`fmt-${keyIdx++}`} className="font-semibold text-text-main">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`fmt-${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`fmt-${keyIdx++}`}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-text-main"
        >
          {token.slice(1, -1)}
        </code>,
      )
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts
}

type ParsedBlock =
  | { type: 'heading'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; lines: string[] }

function parseDescriptionBlocks(content: string): ParsedBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: ParsedBlock[] = []
  let i = 0

  while (i < lines.length) {
    const rawLine = lines[i] ?? ''
    const trimmed = rawLine.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    if (/^#{1,3}\s+/.test(trimmed)) {
      blocks.push({ type: 'heading', text: trimmed.replace(/^#{1,3}\s+/, '') })
      i += 1
      continue
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length) {
        const line = (lines[i] ?? '').trim()
        if (!/^[-*•]\s+/.test(line)) break
        items.push(line.replace(/^[-*•]\s+/, ''))
        i += 1
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length) {
        const line = (lines[i] ?? '').trim()
        if (!/^\d+[.)]\s+/.test(line)) break
        items.push(line.replace(/^\d+[.)]\s+/, ''))
        i += 1
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    const paragraphLines: string[] = []
    while (i < lines.length) {
      const line = (lines[i] ?? '').trim()
      if (!line || /^#{1,3}\s+/.test(line) || /^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
        break
      }
      paragraphLines.push(line)
      i += 1
    }
    blocks.push({ type: 'paragraph', lines: paragraphLines })
  }

  return blocks
}

/**
 * Renders structured Markdown-lite job descriptions safely as React elements
 * (supporting headings, bullet/numbered lists, bold, italic, and inline code).
 */
export function FormattedDescription({
  content,
  className,
}: {
  content: string
  className?: string
}) {
  const blocks = React.useMemo(() => parseDescriptionBlocks(content), [content])

  if (blocks.length === 0) {
    return <p className={cn('text-sm text-text-muted', className)}>No description provided.</p>
  }

  return (
    <div className={cn('space-y-3 text-sm text-text-muted leading-relaxed', className)}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h3 key={idx} className="text-sm font-bold text-text-main pt-1">
              {renderInline(block.text)}
            </h3>
          )
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item)}</li>
              ))}
            </ul>
          )
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item)}</li>
              ))}
            </ol>
          )
        }

        return (
          <p key={idx}>
            {block.lines.map((line, lineIdx) => (
              <React.Fragment key={lineIdx}>
                {lineIdx > 0 && <br />}
                {renderInline(line)}
              </React.Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

export interface RichDescriptionEditorProps {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  required?: boolean
  fillHeight?: boolean
}

export function RichDescriptionEditor({
  id,
  value,
  onChange,
  placeholder,
  rows = 5,
  required,
  fillHeight = false,
}: RichDescriptionEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  const applyWrapFormat = (prefix: string, suffix: string, fallbackText: string) => {
    const el = textareaRef.current
    if (!el) return

    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length
    const selected = value.slice(start, end) || fallbackText
    const nextValue = `${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`

    onChange(nextValue)
    requestAnimationFrame(() => {
      el.focus()
      const selStart = start + prefix.length
      el.setSelectionRange(selStart, selStart + selected.length)
    })
  }

  const applyLinePrefix = (prefix: string, fallbackText: string) => {
    const el = textareaRef.current
    if (!el) return

    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length
    const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1
    const lineEndRaw = value.indexOf('\n', end)
    const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw

    const block = value.slice(lineStart, lineEnd)
    const formattedBlock = block.trim()
      ? block
          .split('\n')
          .map((line, idx) => {
            const cleaned = line.replace(/^(#{1,3}\s+|[-*•]\s+|\d+[.)]\s+)/, '')
            if (prefix === '1. ') {
              return `${idx + 1}. ${cleaned}`
            }
            return `${prefix}${cleaned}`
          })
          .join('\n')
      : `${prefix}${fallbackText}`

    const nextValue = `${value.slice(0, lineStart)}${formattedBlock}${value.slice(lineEnd)}`
    onChange(nextValue)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(lineStart, lineStart + formattedBlock.length)
    })
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-md border border-input bg-transparent shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
        fillHeight && 'flex h-full flex-col',
      )}
    >
      <div
        role="toolbar"
        aria-label="Description formatting"
        className="flex flex-wrap items-center gap-1 border-b border-border-subtle bg-slate-50/80 px-2 py-1.5"
      >
        <button
          type="button"
          onClick={() => applyWrapFormat('**', '**', 'bold text')}
          title="Bold"
          aria-label="Bold"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-colors cursor-pointer"
        >
          <Bold className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => applyWrapFormat('*', '*', 'italic text')}
          title="Italic"
          aria-label="Italic"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-colors cursor-pointer"
        >
          <Italic className="size-3.5" aria-hidden="true" />
        </button>
        <span className="mx-1 h-4 w-px bg-border-subtle" aria-hidden="true" />
        <button
          type="button"
          onClick={() => applyLinePrefix('## ', 'Section Heading')}
          title="Heading"
          aria-label="Heading"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-colors cursor-pointer"
        >
          <Heading2 className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => applyLinePrefix('- ', 'List item')}
          title="Bullet List"
          aria-label="Bullet List"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-colors cursor-pointer"
        >
          <List className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => applyLinePrefix('1. ', 'First item')}
          title="Numbered List"
          aria-label="Numbered List"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-colors cursor-pointer"
        >
          <ListOrdered className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <textarea
        ref={textareaRef}
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={cn(
          'w-full bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground resize-none',
          fillHeight && 'min-h-[178px] flex-1',
        )}
      />
    </div>
  )
}
