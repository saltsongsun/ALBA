'use client'

// ✏️ 정기 개선 2026-12-18 21:35: 새 부품 — 공고 쓰기·고치기 '일정 · 인원' 아래 '같은 날 다른 행사'
// 고른 날짜(시작~종료)에 이미 있는 이 회사 공고와 내 다른 회사 행사를 보여 줌 (같은 날 공고를 두 번 올리거나, 같은 사람·담당자가 두 곳에 겹치지 않게)
// 보여 주기만 · 저장·확정 규칙은 그대로 · 날짜를 바꿀 때마다 0.25초 내려오고, 시간 띠는 0.25초 자라고, '시간 겹침'은 0.25초 톡 (움직임 줄이기면 모두 없음)
// ✏️ 정기 개선 2026-12-27 04:35: 날짜마다 시간이 다른 공고 — 겹치는 날마다 그날 시간으로 견줌 (이 공고 · 그 행사 둘 다)
//   겹치는 날이 일부만이면 '· 12/27 겹침 +1일' (0.25초 톡) · 그 행사가 날짜마다 시간이 다르면 '날짜별 시간' 칩 · 시간 띠는 겹치는 첫날(없으면 첫날) 기준
//   날짜별 시간을 고쳐 겹침이 풀리면 그 줄에 '✓ 이제 안 겹쳐요' 2.4초 (0.25초 톡) · 움직임 줄이기면 모두 그냥 보임 · 날짜별 시간이 없으면 예전과 똑같음
import { useEffect, useRef, useState } from 'react' // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가)
import { dateList, fmtDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-27 04:35: dateList 추가 (예전: fmtDate만)

export type DayJob = {
  id: string
  /** 이 회사 공고인지 (아니면 내가 대표·관리자로 있는 다른 회사) */
  own: boolean
  /** 회사 부르는 이름 ('주식회사' 같은 말 뺀 이름) */
  co: string
  title: string
  sd: string
  ed: string
  st: string
  et: string
  draft: boolean
  approved: number
  /** ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 기본 시간과 다른 날만 {날짜: 시작·끝 HH:MM} · 없으면 날마다 기본 시간 */
  dt?: Record<string, { start: string; end: string }>
}

const DAY = 1440
const mins = (t: string) => (/^\d{1,2}:\d{2}/.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : NaN)
/** 하루(0~24시) 위의 구간 — 밤샘이면 두 조각 (시작~24시, 0시~끝) */
function segs(st: string, et: string): [number, number][] {
  const s = mins(st)
  const e = mins(et)
  if (Number.isNaN(s) || Number.isNaN(e)) return []
  return e <= s ? [[s, DAY], [0, e]].filter(([a, b]) => b > a) as [number, number][] : [[s, e]]
}
function cross(a: [number, number][], b: [number, number][]): [number, number][] {
  const out: [number, number][] = []
  for (const [s1, e1] of a) for (const [s2, e2] of b) if (Math.max(s1, s2) < Math.min(e1, e2)) out.push([Math.max(s1, s2), Math.min(e1, e2)])
  return out
}
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const pct = (m: number) => `${(m / DAY) * 100}%`

function Bar({ mine, theirs, both }: { mine: [number, number][]; theirs: [number, number][]; both: [number, number][] }) {
  const seg = (k: string, [a, b]: [number, number], cls: string) => (
    <span
      key={k}
      className={`absolute inset-y-0 origin-left animate-grow rounded-full [animation-delay:0ms] [animation-duration:250ms] motion-reduce:animate-none ${cls}`}
      style={{ left: pct(a), width: pct(b - a) }}
    />
  )
  return (
    <span aria-hidden className="relative mt-1 block h-1.5 overflow-hidden rounded-full bg-line/60" data-same-day-bar>
      {/* 아래부터 새 공고 → 그 행사 → 겹침 (그 행사가 새 공고에 가려지지 않게) */}
      {mine.map((s, i) => seg(`m${i}`, s, 'bg-brand-500/35'))}
      {theirs.map((s, i) => seg(`t${i}`, s, 'bg-slate-400/80'))}
      {both.map((s, i) => seg(`b${i}`, s, 'bg-amber-400'))}
    </span>
  )
}

// ✏️ 정기 개선 2026-12-27 04:35: dt 추가 — 이 공고에서 기본 시간과 다르게 적은 날 (입력칸 '날짜마다 시간 다르게' 값 · 없으면 예전처럼 기본 시간만)
export default function SameDayJobs({
  jobs,
  sd,
  ed,
  st,
  et,
  isNew,
  dt,
}: {
  jobs: DayJob[]
  sd: string
  ed: string
  st: string
  et: string
  isNew: boolean
  dt?: Record<string, { start: string; end: string }> | null
}) {
  // ✏️ 정기 개선 2026-12-27 04:35: 아래 '이제 안 겹쳐요' 기억(훅)을 먼저 두려고 '없으면 안 보임'을 rows 계산 뒤로 옮김 (예전: 맨 위에서 바로 return null)
  const okDate = jobs.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(sd)
  const end = /^\d{4}-\d{2}-\d{2}$/.test(ed) && ed >= sd ? ed : sd
  const mine = segs(st, et)
  const rows = (okDate ? jobs : [])
    .filter((j) => j.sd <= end && j.ed >= sd)
    .map((j) => {
      // ✏️ 정기 개선 2026-12-27 04:35: 겹치는 날마다 그날 시간으로 견줌 (예전: 기본 시간끼리 한 번 — theirs = segs(j.st, j.et) · both = cross(mine, theirs))
      const days = dateList(j.sd > sd ? j.sd : sd, j.ed < end ? j.ed : end)
      const per = days.map((d) => {
        const m = dt?.[d] ? segs(dt[d].start, dt[d].end) : mine
        const t = j.dt?.[d] ? segs(j.dt[d].start, j.dt[d].end) : segs(j.st, j.et)
        return { d, m, t, both: cross(m, t) }
      })
      const hits = per.filter((x) => x.both.length > 0)
      const at = hits[0] ?? per[0] ?? { d: sd, m: mine, t: segs(j.st, j.et), both: [] as [number, number][] }
      return {
        ...j,
        theirs: at.t,
        both: at.both,
        clash: hits.length > 0,
        mineAt: at.m, // 시간 띠에 그릴 이 공고 시간 (그날)
        hitDays: hits.map((x) => x.d),
        someDays: days.length > 1 && hits.length > 0 && hits.length < days.length, // 겹치는 날 중 일부만 시간이 겹침
        varied: !!j.dt && days.some((d) => !!j.dt?.[d]), // 그 행사가 겹치는 날 가운데 기본과 다른 시간인 날이 있음
      }
    })
    // 시간이 겹치는 것 먼저 → 이 회사 것 먼저 → 날짜·시간 순
    .sort((a, b) => Number(b.clash) - Number(a.clash) || Number(b.own) - Number(a.own) || a.sd.localeCompare(b.sd) || a.st.localeCompare(b.st))
  // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 방금까지 겹치던 줄이 안 겹치게 되면 잠깐 '✓ 이제 안 겹쳐요'
  const sig = rows.map((r) => `${r.id}:${r.clash ? 1 : 0}`).join(',')
  const prev = useRef<Map<string, boolean>>(new Map())
  const [freed, setFreed] = useState<string[]>([])
  useEffect(() => {
    const pairs = sig ? sig.split(',').map((x) => [x.slice(0, x.lastIndexOf(':')), x.endsWith(':1')] as [string, boolean]) : []
    const now = pairs.filter(([id, c]) => !c && prev.current.get(id)).map(([id]) => id)
    prev.current = new Map(pairs)
    if (now.length) setFreed((f) => [...new Set([...f.filter((id) => !pairs.some(([x, c]) => x === id && c)), ...now])])
    else setFreed((f) => (f.some((id) => pairs.some(([x, c]) => x === id && c)) ? f.filter((id) => !pairs.some(([x, c]) => x === id && c)) : f))
  }, [sig])
  useEffect(() => {
    if (!freed.length) return
    const t = setTimeout(() => setFreed([]), 2400)
    return () => clearTimeout(t)
  }, [freed])
  if (!rows.length) return null
  const clashN = rows.filter((r) => r.clash).length
  const shown = rows.slice(0, 3)
  const ownN = rows.filter((r) => r.own).length
  return (
    <div
      key={rows.map((r) => r.id).join(',')}
      role="status"
      className="animate-[slide-down_0.25s_var(--ease-spring)_both] rounded-2xl bg-bg p-3 ring-1 ring-line motion-reduce:animate-none"
      data-same-day={rows.length}
      data-same-day-clash={clashN || undefined}
    >
      <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-bold text-ink">
        <span className="whitespace-nowrap">같은 날 다른 행사 {rows.length}개</span>
        {ownN > 0 && ownN < rows.length && <span className="text-xs font-semibold whitespace-nowrap text-mute">· 이 회사 {ownN}</span>}
        {clashN > 0 && (
          <span className="badge animate-pop bg-amber-100 whitespace-nowrap text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-same-day-clash-badge>
            시간 겹침 {clashN}
          </span>
        )}
      </p>
      <ul className="mt-2 space-y-2.5">
        {shown.map((r) => (
          <li key={r.id} className="min-w-0" data-same-day-job={r.id} data-own={r.own ? '' : undefined} data-clash={r.clash ? '' : undefined}>
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                className={`max-w-[7rem] shrink-0 truncate rounded-md px-1.5 py-0.5 text-[11px] font-bold ${r.own ? 'bg-brand-50 text-brand-700' : 'bg-white text-sub ring-1 ring-line'}`}
                data-same-day-co
              >
                {r.own ? '이 회사' : r.co}
              </span>
              <b className="min-w-0 truncate text-sm font-semibold text-ink">{r.title}</b>
              {r.draft && <span className="shrink-0 text-[11px] font-semibold text-mute">임시저장</span>}
              {/* ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 그 행사가 고른 날 가운데 시간이 다른 날이 있음 */}
              {r.varied && (
                <span className="shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand-700" data-same-day-varied>
                  날짜별 시간
                </span>
              )}
            </span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-sub tabular-nums">
              <span className="min-w-0 truncate">
                {r.sd === r.ed ? fmtDate(r.sd) : `${fmtDate(r.sd)}~${md(r.ed)}`} {r.st}~{r.et}
                {r.approved > 0 && ` · 확정 ${r.approved}명`}
              </span>
              {/* ✏️ 정기 개선 2026-12-27 04:35: 겹치는 날 중 일부만이면 그날을 적음 '· 12/27 겹침 +1일' (0.25초 톡 · 날이 바뀌면 다시) — 모든 날이면 예전 그대로 '· 시간 겹침' */}
              {r.clash &&
                (r.someDays ? (
                  <b
                    key={r.hitDays.join(',')}
                    className="shrink-0 animate-[pop_0.25s_ease-out_both] font-semibold text-amber-700 motion-reduce:animate-none"
                    data-same-day-hit={r.hitDays.join(',')}
                  >
                    · {md(r.hitDays[0])} 겹침{r.hitDays.length > 1 && ` +${r.hitDays.length - 1}일`}
                  </b>
                ) : (
                  <b className="shrink-0 font-semibold text-amber-700">· 시간 겹침</b>
                ))}
              {/* ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 방금 겹침이 풀림 — 2.4초 (0.25초 톡) */}
              {!r.clash && freed.includes(r.id) && (
                <b className="shrink-0 animate-[pop_0.25s_ease-out_both] font-semibold text-emerald-700 motion-reduce:animate-none" role="status" data-same-day-freed>
                  · ✓ 이제 안 겹쳐요
                </b>
              )}
            </span>
            {/* ✏️ 정기 개선 2026-12-27 04:35: 이 공고 쪽도 그날 시간 (예전: mine={mine}) */}
            <Bar mine={r.mineAt} theirs={r.theirs} both={r.both} />
          </li>
        ))}
      </ul>
      {rows.length > shown.length && <p className="mt-2 text-xs text-mute">외 {rows.length - shown.length}개</p>}
      {/* 띠 읽는 법 (한 줄 · 360px에서도) */}
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-mute" aria-hidden>
        <span className="flex items-center gap-1 whitespace-nowrap">
          <span className="h-1.5 w-3 rounded-full bg-brand-500/35" />
          {isNew ? '새 공고' : '이 공고'}
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap">
          <span className="h-1.5 w-3 rounded-full bg-slate-400/80" />그 행사
        </span>
        {clashN > 0 && (
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="h-1.5 w-3 rounded-full bg-amber-400" />
            겹침
          </span>
        )}
      </p>
      {clashN > 0 && <p className="mt-1.5 text-xs text-amber-800">같은 사람을 두 곳에 확정하지 않게 봐 주세요</p>}
    </div>
  )
}
