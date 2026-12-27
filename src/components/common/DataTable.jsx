import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react'
import { EmptyState } from './ui'

const PAGE = 8

/**
 * Tableau triable et paginé ; devient une liste de fiches quand la place manque (téléphone, tablette).
 * columns : { key, label, render?(row), sort?(row), align? } — la première colonne sert de titre.
 */
export default function DataTable({ columns, rows, onRowClick, actions, empty, caption, resetKey }) {
  const [sort, setSort] = useState({ key: null, dir: 1 })
  const [page, setPage] = useState(0)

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
              <tr key={r.id} className={`transition-colors hover:bg-violet-50/60 ${onRowClick ? 'cursor-pointer' : ''}`} onClick={() => onRowClick?.(r)}>
                {columns.map((c) => <td key={c.key} className={`px-3 py-3.5 first:pl-4 ${c.align === 'right' ? 'text-right' : ''}`}>{cell(c, r)}</td>)}
                {actions && <td className="py-1.5 pl-1 pr-3" onClick={(e) => e.stopPropagation()}><div className="flex justify-end">{actions(r)}</div></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid grid-cols-1 @min-[940px]:hidden @min-[620px]:grid-cols-2">
        {view.map((r) => (
          <li key={r.id} className="min-w-0 border-b border-line px-4 py-4 last:border-b-0 @min-[620px]:odd:not-last:border-r">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 break-words [&>span+span]:truncate" onClick={() => onRowClick?.(r)}>{cell(first, r)}</div>
              {actions && <div className="-mb-2 -mr-3 -mt-2 flex">{actions(r)}</div>}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {rest.map((c) => <div key={c.key} className="min-w-0"><dt className="mb-0.5 text-xs text-muted">{c.label}</dt><dd>{cell(c, r)}</dd></div>)}
            </dl>
          </li>
        ))}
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
