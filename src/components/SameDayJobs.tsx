'use client'

// ✏️ 정기 개선 2026-12-18 21:35: 새 부품 — 공고 쓰기·고치기 '일정 · 인원' 아래 '같은 날 다른 행사'
// 고른 날짜(시작~종료)에 이미 있는 이 회사 공고와 내 다른 회사 행사를 보여 줌 (같은 날 공고를 두 번 올리거나, 같은 사람·담당자가 두 곳에 겹치지 않게)
// 보여 주기만 · 저장·확정 규칙은 그대로 · 날짜를 바꿀 때마다 0.25초 내려오고, 시간 띠는 0.25초 자라고, '시간 겹침'은 0.25초 톡 (움직임 줄이기면 모두 없음)
import { fmtDate } from '@/lib/time'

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

export default function SameDayJobs({ jobs, sd, ed, st, et, isNew }: { jobs: DayJob[]; sd: string; ed: string; st: string; et: string; isNew: boolean }) {
  if (!jobs.length || !/^\d{4}-\d{2}-\d{2}$/.test(sd)) return null
  const end = /^\d{4}-\d{2}-\d{2}$/.test(ed) && ed >= sd ? ed : sd
  const mine = segs(st, et)
  const rows = jobs
    .filter((j) => j.sd <= end && j.ed >= sd)
    .map((j) => {
      const theirs = segs(j.st, j.et)
      const both = cross(mine, theirs)
      return { ...j, theirs, both, clash: both.length > 0 }
    })
    // 시간이 겹치는 것 먼저 → 이 회사 것 먼저 → 날짜·시간 순
    .sort((a, b) => Number(b.clash) - Number(a.clash) || Number(b.own) - Number(a.own) || a.sd.localeCompare(b.sd) || a.st.localeCompare(b.st))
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
            </span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-sub tabular-nums">
              <span className="min-w-0 truncate">
                {r.sd === r.ed ? fmtDate(r.sd) : `${fmtDate(r.sd)}~${md(r.ed)}`} {r.st}~{r.et}
                {r.approved > 0 && ` · 확정 ${r.approved}명`}
              </span>
              {r.clash && <b className="shrink-0 font-semibold text-amber-700">· 시간 겹침</b>}
            </span>
            <Bar mine={mine} theirs={r.theirs} both={r.both} />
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
