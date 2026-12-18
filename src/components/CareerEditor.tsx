'use client'

import { useEffect, useRef, useState } from 'react'
import type { Career } from '@/lib/careers'

// ✏️ 정기 개선 2026-12-18 10:35: fresh 추가 — 방금 넣은 줄 표시 (예전: type Row = Career & { key: number })
type Row = Career & { key: number; fresh?: 'empty' | 'suggest' }
let seq = 0

/** ✏️ 정기 개선 2026-12-18 10:35: 같은 경력인지 (띄어쓰기 무시한 행사 이름 + 기간의 연.월) — 서버 careerKey와 같은 규칙 */
const keyOf = (c: Pick<Career, 'event' | 'period'>) => `${c.event.replace(/\s+/g, '')}|${c.period.slice(0, 7)}`

/** 경력 입력: 행사명·기간·역할을 한 줄씩 더하고 지움 (name="careers"로 JSON을 보냄) */
// ✏️ 정기 개선 2026-12-18 10:35: suggest 추가 — 내 정보에서만 '이 앱에서 일한 행사'를 한 번에 넣기 (가입 화면은 예전 그대로 · 예전: { initial = [] }만)
export default function CareerEditor({ initial = [], suggest = [] }: { initial?: Career[]; suggest?: (Career & { id: string })[] }) {
  const [rows, setRows] = useState<Row[]>(() => (initial.length ? initial : []).map((c) => ({ ...c, key: ++seq })))
  const set = (key: number, k: keyof Career, v: string) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [k]: v } : r)))
  // ✏️ 정기 개선 2026-12-18 10:35: '+ 경력 추가'로 만든 빈 줄은 행사명 칸에 바로 커서 (예전: 줄만 생기고 다시 눌러야 했음)
  const add = () => setRows((rs) => [...rs, { key: ++seq, event: '', period: '', role: '', fresh: 'empty' }])
  const value = JSON.stringify(rows.map(({ event, period, role }) => ({ event, period, role })))

  // ✏️ 정기 개선 2026-12-18 10:35 (새로 추가): '지우기'를 잘못 눌렀을 때 5초 안에 되돌리기 (저장 전이라도 적은 글이 사라지지 않게)
  //   예전: 누르면 바로 사라지고 되돌릴 수 없었음
  const [undo, setUndo] = useState<{ row: Row; index: number; n: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])
  const remove = (r: Row, i: number) => {
    setRows((rs) => rs.filter((x) => x.key !== r.key))
    // 빈 줄은 되돌릴 것이 없음
    if (!r.event.trim() && !r.period.trim() && !r.role.trim()) return
    setUndo({ row: { ...r, fresh: undefined }, index: i, n: i + 1 })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setUndo(null), 5000)
  }
  const restore = () => {
    if (!undo) return
    setRows((rs) => [...rs.slice(0, undo.index), { ...undo.row, fresh: 'suggest' }, ...rs.slice(undo.index)])
    setUndo(null)
    if (timer.current) clearTimeout(timer.current)
  }

  // ✏️ 정기 개선 2026-12-18 10:35 (새로 추가): 이 앱에서 일한 행사 — 누르면 경력 줄로 (이미 있는 것은 '✓ 넣음')
  const have = new Set(rows.map(keyOf))
  const left = suggest.filter((s) => !have.has(keyOf(s)))
  const put = (list: (Career & { id: string })[]) =>
    setRows((rs) => {
      const h = new Set(rs.map(keyOf))
      const add = list.filter((s) => !h.has(keyOf(s))).map((s) => ({ event: s.event, period: s.period, role: s.role, key: ++seq, fresh: 'suggest' as const }))
      // 새 경력은 위로 (최근 것이 먼저 보이게) · 20개까지
      return [...add, ...rs].slice(0, 20)
    })
  const full = rows.length >= 20

  return (
    <div className="space-y-2">
      {suggest.length > 0 && (
        <div className="animate-rise space-y-2 rounded-xl bg-brand-50 p-3 [animation-duration:250ms] motion-reduce:animate-none" data-career-suggest>
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 text-sm font-bold">
              이 앱에서 일한 행사 <span className="tabular-nums text-brand-700">{suggest.length}</span>개
            </p>
            {left.length >= 2 && !full && (
              <button type="button" onClick={() => put(left)} className="shrink-0 text-xs font-bold text-brand-700 transition active:scale-95" data-career-add-all>
                모두 넣기
              </button>
            )}
          </div>
          <ul className="space-y-1.5">
            {suggest.map((s) => {
              const inn = have.has(keyOf(s))
              return (
                <li key={s.id} className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2" data-career-pick={inn ? 'in' : 'out'}>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm">{s.event}</b>
                    {/* 기간 · 하는 일 — 360px에서 하는 일이 잘리지 않게 두 줄까지 */}
                    <span className="line-clamp-2 text-xs text-sub">{[s.period, s.role].filter(Boolean).join(' · ')}</span>
                  </span>
                  {inn ? (
                    <span className="shrink-0 animate-pop text-xs font-bold text-emerald-700 [animation-duration:200ms] motion-reduce:animate-none">✓ 넣음</span>
                  ) : (
                    <button type="button" disabled={full} onClick={() => put([s])} className="btn-soft btn-sm shrink-0 transition active:scale-95 disabled:opacity-50" aria-label={`${s.event} 경력에 넣기`}>
                      + 넣기
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="text-xs leading-snug text-mute">회사 이름은 넣지 않아요 · 넣은 뒤 고칠 수 있어요 · ‘경력 저장’을 눌러야 저장돼요</p>
        </div>
      )}
      {rows.length === 0 && <p className="text-sm text-mute">행사 스태프로 일한 경험이 있으면 적어 주세요. 확정에 도움이 돼요.</p>}
      {rows.map((r, i) => (
        // ✏️ 정기 개선 2026-12-18 10:35: 새로 만든 빈 줄은 0.25초 떠오르고, 일한 행사에서 넣은 줄·되돌린 줄은 테두리가 0.3초 한 번 퍼짐 (움직임 줄이기면 없음 · 예전: 그냥 나타남)
        <div
          key={r.key}
          className={`space-y-1.5 rounded-xl bg-bg p-3${r.fresh === 'empty' ? ' animate-rise [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
          data-career-row
          data-fresh={r.fresh}
          data-filled={r.fresh === 'suggest' ? '' : undefined}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-mute">경력 {i + 1}</span>
            {/* ✏️ 정기 개선 2026-12-18 10:35: 지우면 아래에 '되돌리기' (예전: onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}) */}
            <button type="button" onClick={() => remove(r, i)} className="text-xs font-semibold text-rose-500">
              지우기
            </button>
          </div>
          <input
            className="input py-2 text-sm"
            value={r.event}
            onChange={(e) => set(r.key, 'event', e.target.value)}
            placeholder="행사명 (예: 부산국제영화제)"
            maxLength={60}
            // ✏️ 정기 개선 2026-12-18 10:35: 빈 줄을 새로 만들었으면 바로 적을 수 있게
            autoFocus={r.fresh === 'empty'}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input className="input py-2 text-sm" value={r.period} onChange={(e) => set(r.key, 'period', e.target.value)} placeholder="기간 (예: 2025.10, 3일)" maxLength={30} />
            <input className="input py-2 text-sm" value={r.role} onChange={(e) => set(r.key, 'role', e.target.value)} placeholder="역할 (예: 안내·주차)" maxLength={40} />
          </div>
        </div>
      ))}
      {undo && (
        <p
          role="status"
          className="flex animate-pop items-center justify-between gap-2 rounded-xl bg-ink px-3 py-2 text-sm text-white [animation-duration:200ms] motion-reduce:animate-none"
          data-career-undo
        >
          <span className="min-w-0 truncate">
            경력 {undo.n}
            {[2, 4, 5, 9].includes(undo.n % 10) ? '를' : '을'} 지웠어요
          </span>
          <button type="button" onClick={restore} className="shrink-0 font-bold text-amber-300 transition active:scale-95">
            되돌리기
          </button>
        </p>
      )}
      {rows.length < 20 && (
        <button type="button" onClick={add} className="btn-gray btn-sm w-full">
          + 경력 추가
        </button>
      )}
      <input type="hidden" name="careers" value={value} />
    </div>
  )
}
