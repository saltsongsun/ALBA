'use client'

// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 새 부품 — 여러 날 공고에서 '날짜마다 시간 다르게' (예: 24일 9~18시, 25일 10~15시)
// · 켜면 공고 기간의 날마다 한 줄 (날짜 · 시작 · 종료) — 처음엔 모두 위의 기본 시간, 바꾼 날만 연한 색 + '되돌리기'
// · 저장 칸(day_times, 숨은 칸)에는 기본 시간과 다른 날만 JSON으로 — 서버(parseDayTimes)가 기간·시각을 다시 확인
// · 끄면 저장할 때 모든 날이 기본 시간 · 하루짜리이거나 두 달(62일) 넘는 기간이면 칸 자체가 없음
// · 펼침 0.25초 · 'n일 다름' 칩 0.25초 톡 · 바뀐 줄 색 0.2초 — 움직임 줄이기면 모두 없음
import { useEffect, useRef, useState } from 'react'
import { DAY_TIMES_MAX_DAYS } from '@/lib/dayTimes'
import type { DayTimes } from '@/lib/types'

const dow = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay()
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const WD = ['일', '월', '화', '수', '목', '금', '토']

function days(sd: string, ed: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sd) || !/^\d{4}-\d{2}-\d{2}$/.test(ed) || ed < sd) return []
  const out: string[] = []
  const t = new Date(sd + 'T00:00:00Z')
  for (let d = sd; d <= ed && out.length <= DAY_TIMES_MAX_DAYS; d = t.toISOString().slice(0, 10)) {
    out.push(d)
    t.setUTCDate(t.getUTCDate() + 1)
  }
  return out
}

/** 시작~종료 길이 (밤샘이면 다음날까지) — '8시간', '5시간 30분' */
function lenText(s: string, e: string): string {
  const [sh, sm] = s.split(':').map(Number)
  const [eh, em] = e.split(':').map(Number)
  if ([sh, sm, eh, em].some((n) => !Number.isFinite(n))) return ''
  let m = eh * 60 + em - (sh * 60 + sm)
  if (m <= 0) m += 24 * 60
  const h = Math.floor(m / 60)
  return `${h ? `${h}시간` : ''}${m % 60 ? ` ${m % 60}분` : ''}`.trim()
}

export default function DayTimesField({
  sd,
  ed,
  st,
  et,
  initial,
  onUpdate,
}: {
  sd: string
  ed: string
  /** 위 칸의 기본 시작·종료 (HH:MM) */
  st: string
  et: string
  initial?: DayTimes | null
  /** 숨은 칸 값이 바뀐 뒤 폼 요약·바뀐 내용 미리보기를 다시 계산하게 */
  onUpdate?: () => void
}) {
  const list = days(sd, ed)
  const show = list.length >= 2 && list.length <= DAY_TIMES_MAX_DAYS
  const [edits, setEdits] = useState<Record<string, { start: string; end: string }>>(() => {
    const out: Record<string, { start: string; end: string }> = {}
    for (const [d, t] of Object.entries(initial ?? {})) out[d] = { start: t.start.slice(0, 5), end: t.end.slice(0, 5) }
    return out
  })
  const [on, setOn] = useState(() => Object.keys(initial ?? {}).some((d) => d >= sd && d <= ed))
  const [opened, setOpened] = useState(false) // 이번에 켰을 때만 펼침 움직임 (처음부터 켜진 공고 수정은 그대로)

  const timeOf = (d: string) => edits[d] ?? { start: st, end: et }
  const changed = list.filter((d) => {
    const t = edits[d]
    return !!t && (t.start !== st || t.end !== et)
  })
  const value = on && show && changed.length ? JSON.stringify(Object.fromEntries(changed.map((d) => [d, edits[d]]))) : ''

  // 숨은 칸이 새 값으로 그려진 다음에 폼 쪽 계산을 다시 (입력 이벤트 때는 아직 예전 값)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    onUpdate?.()
  }, [value, show]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!show) return null

  const put = (d: string, k: 'start' | 'end', v: string) => setEdits((e) => ({ ...e, [d]: { ...timeOf(d), [k]: v } }))
  const reset = (d: string) =>
    setEdits((e) => {
      const next = { ...e }
      delete next[d]
      return next
    })

  return (
    <div data-day-times>
      <input type="hidden" name="day_times" value={value} />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-controls="day-times-list"
          onClick={() => {
            setOn(!on)
            setOpened(!on)
          }}
          className="inline-flex items-center gap-2 rounded-full py-1 pr-1 text-sm font-semibold text-ink"
          data-day-times-toggle
        >
          <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${on ? 'bg-brand-600' : 'bg-line'}`}>
            <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none ${on ? 'translate-x-4' : ''}`} />
          </span>
          날짜마다 시간 다르게
        </button>
        {on && changed.length > 0 && (
          <span key={changed.length} className="badge animate-pop bg-brand-50 text-brand-700 motion-reduce:animate-none" data-day-times-count>
            {changed.length}일 다름
          </span>
        )}
        {!on && changed.length > 0 && (
          <span className="text-xs text-amber-700" data-day-times-off>
            저장하면 {changed.length}일 모두 기본 시간이에요
          </span>
        )}
      </div>
      {on && (
        <div
          id="day-times-list"
          className={`mt-2 rounded-2xl border border-line bg-white p-2 ${opened ? 'animate-[slide-down_0.25s_ease-out_both] motion-reduce:animate-none' : ''}`}
        >
          <p className="px-1 pb-1.5 text-xs text-mute">
            기본 {st}~{et} · 다른 날만 고치세요
          </p>
          <ul className="space-y-1">
            {list.map((d) => {
              const t = timeOf(d)
              const diff = changed.includes(d)
              const w = dow(d)
              const tone = w === 6 ? 'text-sky-600' : w === 0 ? 'text-rose-600' : 'text-ink'
              return (
                <li
                  key={d}
                  className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1 rounded-xl px-1.5 py-1.5 transition-colors duration-200 motion-reduce:transition-none ${diff ? 'bg-brand-50' : ''}`}
                  data-day-row={d}
                  data-changed={diff ? '' : undefined}
                >
                  {/* 날짜 줄 따로 (360px에서 '12/21(' '월)'로 끊기고 시각 칸이 좁아 오전·오후가 잘리던 것 → 두 줄로 · 시각 칸 넓게) */}
                  <div className="col-span-3 flex min-w-0 items-baseline justify-between gap-2 px-0.5 leading-tight">
                    <span className="whitespace-nowrap">
                      <span className={`text-sm font-bold tabular-nums ${tone}`}>
                        {md(d)}
                        <span className="text-xs font-semibold">({WD[w]})</span>
                      </span>
                      <span className="ml-1.5 text-[11px] text-mute">{lenText(t.start, t.end)}</span>
                    </span>
                    {diff && (
                      <button type="button" onClick={() => reset(d)} className="shrink-0 text-xs font-semibold text-brand-700 underline-offset-2 hover:underline" data-day-reset>
                        되돌리기
                      </button>
                    )}
                  </div>
                  <input
                    type="time"
                    aria-label={`${md(d)} 시작`}
                    className="input px-2 py-1.5 text-sm"
                    value={t.start}
                    onChange={(e) => put(d, 'start', e.currentTarget.value)}
                    required={on}
                  />
                  <span aria-hidden className="text-sub">
                    ~
                  </span>
                  <input
                    type="time"
                    aria-label={`${md(d)} 종료`}
                    className="input px-2 py-1.5 text-sm"
                    value={t.end}
                    onChange={(e) => put(d, 'end', e.currentTarget.value)}
                    required={on}
                  />
                </li>
              )
            })}
          </ul>
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 pt-1.5 text-xs text-mute">
            <span>종료가 시작보다 이르면 다음날 끝나요</span>
            {changed.length > 0 && (
              <button type="button" onClick={() => setEdits({})} className="font-semibold text-brand-700" data-day-reset-all>
                모두 기본 시간으로
              </button>
            )}
          </p>
        </div>
      )}
    </div>
  )
}
