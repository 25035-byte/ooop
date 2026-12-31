import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react'
import { EmptyState } from './ui'

const PAGE = 8

/**
 * Tableau triable et paginé ; devient une liste de fiches à déplier quand la place manque (téléphone, tablette).
 * columns : { key, label, render?(row), sort?(row), align?, brief? } — la première colonne sert de titre,
 * les colonnes `brief` restent visibles quand la fiche est repliée.
 */
export default function DataTable({ columns, rows, onRowClick, actions, empty, caption, resetKey }) {
  const [sort, setSort] = useState({ key: null, dir: 1 })
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null) // fiche dépliée

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key)
    if (!col) return rows
    const val = col.sort ?? ((r) => r[col.key])
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b)
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fr', { numeric: true })) * sort.dir
    })
  }, [rows, sort, columns])

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE))
  useEffect(() => { if (page >= pages) setPage(pages - 1) }, [page, pages])
  useEffect(() => setPage(0), [resetKey]) // nouvelle recherche : retour à la première page
  const view = sorted.slice(page * PAGE, page * PAGE + PAGE)
  const toggle = (key) => setSort((s) => (s.key === key ? { key, dir: -s.dir } : { key, dir: 1 }))
  const cell = (c, r) => (c.render ? c.render(r) : r[c.key])

  if (!rows.length) return <EmptyState {...empty} />
  const [first, ...rest] = columns
  const brief = rest.filter((c) => c.brief)

  return (
    <div className="@container">
      <div className="hidden overflow-x-auto @min-[940px]:block">
        <table className="w-full text-left">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-line bg-slate-50 text-sm text-slate-700">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'} className={`px-3 py-2 font-semibold first:pl-4 ${c.align === 'right' ? 'text-right' : ''}`}>
                  <button type="button" onClick={() => toggle(c.key)} className="inline-flex items-center gap-1 min-h-9 whitespace-nowrap hover:text-ink pointer-coarse:min-h-11">
                    {c.label}
                    {sort.key !== c.key ? <ChevronsUpDown size={13} className="text-slate-500" /> : sort.dir > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
                  </button>
                </th>
              ))}
              {actions && <th scope="col" className="py-2 pl-3 pr-4 text-right font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {view.map((r) => (
              <tr key={r.id} className={`transition-colors hover:bg-accent-50/60 ${onRowClick ? 'cursor-pointer' : ''}`} onClick={() => onRowClick?.(r)}>
                {columns.map((c) => <td key={c.key} className={`px-3 py-3.5 first:pl-4 ${c.align === 'right' ? 'text-right' : ''}`}>{cell(c, r)}</td>)}
                {actions && <td className="py-1.5 pl-1 pr-3" onClick={(e) => e.stopPropagation()}><div className="flex justify-end">{actions(r)}</div></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid grid-cols-1 @min-[940px]:hidden @min-[620px]:grid-cols-2">
        {view.map((r) => {
          const on = open === r.id
          return (
            <li key={r.id} className="min-w-0 border-b border-line last:border-b-0 @min-[620px]:odd:not-last:border-r">
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : r.id)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50">
                <span className="min-w-0 flex-1 wrap-break-word [&>span+span]:truncate">{cell(first, r)}</span>
                {brief.length > 0 && <span className="flex max-w-[48%] shrink-0 flex-col items-end gap-1 text-right text-sm text-slate-700">{brief.map((c) => <span key={c.key}>{cell(c, r)}</span>)}</span>}
                <ChevronDown size={18} className={`shrink-0 text-slate-500 transition-transform ${on ? 'rotate-180' : ''}`} />
              </button>
              {on && <div className="page-in px-4 pb-4">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3">
                  {rest.filter((c) => !c.brief).map((c) => <div key={c.key} className="min-w-0 wrap-break-word"><dt className="mb-0.5 text-sm text-muted">{c.label}</dt><dd>{cell(c, r)}</dd></div>)}
                </dl>
                {actions && <div className="row-actions mt-4 flex flex-wrap gap-2">{actions(r)}</div>}
              </div>}
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-sm text-muted">
        <span>{page * PAGE + 1}–{Math.min(sorted.length, (page + 1) * PAGE)} sur {sorted.length}</span>
        {pages > 1 && (
          <div className="flex items-center gap-1">
            <button type="button" className="btn-icon disabled:opacity-40" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Page précédente"><ChevronLeft size={16} /></button>
            <span>Page {page + 1} / {pages}</span>
            <button type="button" className="btn-icon disabled:opacity-40" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Page suivante"><ChevronRight size={16} /></button>
          </div>
        )}
      </div>
    </div>
  )
}
