'use client'

/**
 * ✏️ 사용자 요청 2026-12-28 (새로 만듦) "이거 좀 복잡하고 귀찮다 / 여러 일 한탭에서 여러일자 / 여러사람 동시에 다르게 조정가능하게 해줘 / 최적의 앱 디자인해줘"
 *   + "좀더 쉽게 uiux 수정해줘": 근무 시간 한 번에 고치기 표 (출석 체크 탭 ?view=sheet)
 * - 날짜별로 묶은 줄마다 출근·종료만 크게 · 숫자만 쳐도 됨 (930 → 09:30) · Enter는 다음 칸으로
 * - 휴게·추가지급·공제·메모는 줄마다 '더 보기'에 접어 둠 (값이 있으면 접힌 줄에 요약)
 * - 날짜 머리 '모두 근로조건대로' / '모두 앱 기록대로' 한 번 → 그날 보이는 사람 모두에 들어감 (5초 안에 되돌리기)
 * - 줄의 '예정 HH:MM~HH:MM' / '앱 기록 …' 한 번 → 그 사람만
 * - 고친 칸은 노란색 + '예전 HH:MM' · 금액은 정산과 같은 calcDay로 바로 다시 보여 줌 (계산 규칙은 그대로)
 * - 저장은 맨 아래 버튼 하나 (서버 saveTimeSheet가 한 사람 '수정'과 같은 규칙·회사 확인으로 다시 확인)
 * - 지급 완료 기록은 잠금 · 움직임 0.15~0.25초 · 동작 줄이기면 끔
 */
import { useActionState, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import type { FormState } from '@/app/actions/auth'
import { calcDay, jobDay, shiftOf, type AttendanceTimes, type PayRule } from '@/lib/pay'
import { fmtDate, hhmm, kstAt, kstDate, kstTime, minutesText } from '@/lib/time'
import { won } from '@/lib/format'
import { FormMessage, SubmitButton, haptic } from '@/components/ui'
import Icon from '@/components/Icon'

export type SheetRow = {
  id: string
  uid: string
  name: string
  date: string
  clockIn: string
  clockOut: string | null
  adjIn: string | null
  adjOut: string | null
  brk: number | null
  extra: number
  ded: number
  note: string
  paid: boolean
  otMin: number
  otStatus: 'pending' | 'agreed' | 'rejected' | null
  schedStart: string | null
  schedEnd: string | null
}

type Field = 'in' | 'out' | 'brk' | 'extra' | 'ded' | 'note'
type Draft = Partial<Record<Field, string>>
const DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')

/** 숫자만 쳐도 시각으로: 9 → 09:00 · 930 → 09:30 · 1902 → 19:02 · 틀리면 null */
function toTime(raw: string): string | null {
  const v = raw.replace(/\s/g, '').replace('：', ':')
  const m = /^(\d{1,2}):?(\d{2})$/.exec(v) ?? (/^\d{1,2}$/.test(v) ? [v, v, '00'] : null)
  if (!m) return null
  const h = Number(m[1])
  const mi = Number(m[2])
  return h <= 23 && mi <= 59 ? `${pad(h)}:${pad(mi)}` : null
}
const toNum = (raw: string): number | null => {
  const v = raw.replace(/[,\s원분]/g, '')
  if (v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n) : NaN
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function baseOf(r: SheetRow): Record<Field, string> {
  const out = r.adjOut ?? r.clockOut
  return {
    in: kstTime(r.adjIn ?? r.clockIn),
    out: out ? kstTime(out) : '',
    brk: r.brk == null ? '' : String(r.brk),
    extra: r.extra ? String(r.extra) : '',
    ded: r.ded ? String(r.ded) : '',
    note: r.note,
  }
}
/** 같은 값인지 (시각은 09:30 = 930, 금액은 '' = 0, 메모는 앞뒤 빈칸 무시) */
function same(f: Field, a: string, b: string): boolean {
  if (f === 'in' || f === 'out') return (toTime(a) ?? a) === (toTime(b) ?? b)
  if (f === 'note') return a.trim() === b.trim()
  if (f === 'brk') return toNum(a) === toNum(b)
  return (toNum(a) ?? 0) === (toNum(b) ?? 0)
}
/** 칸 값이 맞는지 (비우면 '그대로'라 괜찮음) */
function okField(f: Field, v: string): boolean {
  if (f === 'note') return true
  if (f === 'in' || f === 'out') return v.trim() === '' || !!toTime(v)
  const n = toNum(v)
  if (n === null) return true
  if (Number.isNaN(n)) return false
  if (f === 'brk') return n >= 0 && n <= 600
  if (f === 'ded') return n >= 0 && n <= 10_000_000
  return Math.abs(n) <= 10_000_000
}

/** 고친 값을 넣은 기록 (서버 saveTimeSheet와 같은 규칙 — 미리 보기용) */
function merged(r: SheetRow, d: Draft, now: number) {
  const inBefore = r.adjIn ?? r.clockIn
  const outBefore = r.adjOut ?? r.clockOut
  const inT = d.in ? toTime(d.in) : null
  let outT = d.out ? toTime(d.out) : null
  const inAt = inT ? kstAt(kstDate(inBefore), inT) : new Date(inBefore)
  let outAt: Date | null = outT ? kstAt(kstDate(inAt), outT) : outBefore ? new Date(outBefore) : null
  if (outT && outAt && outAt <= inAt) outAt = new Date(outAt.getTime() + DAY)
  const bad = !!outAt && outAt <= inAt
  const nextDay = !!outAt && kstDate(outAt) !== kstDate(inAt)
  let future = false
  if (!r.clockOut && outT && outAt && outAt.getTime() > now + 60_000) {
    future = true
    outT = null
    outAt = null
  }
  const differs = (a: Date, b: string | null) => !b || Math.abs(a.getTime() - new Date(b).getTime()) >= 60_000
  const brkN = d.brk !== undefined ? toNum(d.brk) : r.brk
  const extraN = d.extra !== undefined ? toNum(d.extra) : r.extra
  const dedN = d.ded !== undefined ? toNum(d.ded) : r.ded
  const t: AttendanceTimes = {
    clock_in: r.clockIn,
    clock_out: r.clockOut,
    adj_in: inT ? (differs(inAt, r.clockIn) ? inAt.toISOString() : null) : r.adjIn,
    adj_out: r.adjOut,
    break_override: brkN === null || Number.isNaN(brkN) ? null : clamp(brkN, 0, 600),
    extra_pay: extraN === null || Number.isNaN(extraN) ? 0 : clamp(extraN, -10_000_000, 10_000_000),
    deduction: dedN === null || Number.isNaN(dedN) ? 0 : clamp(dedN, 0, 10_000_000),
    work_date: r.date,
    ot_minutes: r.otMin,
    ot_status: r.otStatus,
    sched_start: r.schedStart,
    sched_end: r.schedEnd,
  }
  if (outT && outAt) {
    if (!r.clockOut) {
      t.clock_out = outAt.toISOString()
      t.adj_out = null
    } else t.adj_out = differs(outAt, r.clockOut) ? outAt.toISOString() : null
  }
  return { t, bad, nextDay, future, futureAt: future && d.out ? toTime(d.out) : null }
}

function baseTimes(r: SheetRow): AttendanceTimes {
  return {
    clock_in: r.clockIn,
    clock_out: r.clockOut,
    adj_in: r.adjIn,
    adj_out: r.adjOut,
    break_override: r.brk,
    extra_pay: r.extra,
    deduction: r.ded,
    work_date: r.date,
    ot_minutes: r.otMin,
    ot_status: r.otStatus,
    sched_start: r.schedStart,
    sched_end: r.schedEnd,
  }
}

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${won(Math.abs(n))}`

export default function TimeSheet({
  action,
  rule,
  rows,
  dates,
  focus,
  backHref,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>
  rule: PayRule
  rows: SheetRow[]
  /** 기록이 있는 날 (오름차순) */
  dates: string[]
  /** 처음 볼 날 (기록이 많을 때만 그날부터) */
  focus: string | null
  backHref: string
}) {
  const [state, formAction] = useActionState(action, null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [day, setDay] = useState<string>(() => (rows.length > 60 && focus ? focus : 'all'))
  const [q, setQ] = useState('')
  const [onlyChanged, setOnlyChanged] = useState(false)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [tell, setTell] = useState(true)
  const [flash, setFlash] = useState<Set<string>>(new Set())
  const [bump, setBump] = useState<Record<string, number>>({})
  const [undo, setUndo] = useState<{ prev: Record<string, Draft>; text: string; day: string } | null>(null)
  const [armed, setArmed] = useState(false)
  const [okMsg, setOkMsg] = useState<string | null>(null)
  const [editedAfterSend, setEditedAfterSend] = useState(false)
  const sentRef = useRef<string[]>([])
  // 지금 시각 (아직 안 온 종료 시각 확인용 · 1분마다 새로)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])

  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows])
  const bases = useMemo(() => new Map(rows.map((r) => [r.id, baseOf(r)])), [rows])
  const basePay = useMemo(() => new Map(rows.map((r) => [r.id, calcDay(rule, baseTimes(r))])), [rows, rule])
  const people = useMemo(() => new Set(rows.map((r) => r.uid)).size, [rows])

  // 칸 하나 바꾸기: 원래 값과 같아지면 '고침'에서 뺌
  const put = (prev: Record<string, Draft>, id: string, f: Field, v: string) => {
    const b = bases.get(id)
    if (!b) return prev
    const d = { ...(prev[id] ?? {}) }
    if (same(f, v, b[f])) delete d[f]
    else d[f] = v
    const next = { ...prev }
    if (Object.keys(d).length) next[id] = d
    else delete next[id]
    return next
  }
  const setField = (id: string, f: Field, v: string) => {
    setDrafts((p) => put(p, id, f, v))
    setEditedAfterSend(true)
  }
  const valOf = (id: string, f: Field) => drafts[id]?.[f] ?? bases.get(id)?.[f] ?? ''

  const planOf = (r: SheetRow) => {
    const s = shiftOf(rule, { sched_start: r.schedStart, sched_end: r.schedEnd, work_date: r.date })
    return { in: hhmm(s.start_time), out: hhmm(s.end_time) }
  }
  const appOf = (r: SheetRow) => ({ in: kstTime(r.clockIn), out: r.clockOut ? kstTime(r.clockOut) : '' })

  // 여러 줄에 한 번에 (그날 모두 근로조건대로 / 앱 기록대로)
  const applyMany = (list: SheetRow[], pick: (r: SheetRow) => { in: string; out: string }, text: string, d: string) => {
    const targets = list.filter((r) => !r.paid)
    if (!targets.length) return
    let next = drafts
    for (const r of targets) {
      const v = pick(r)
      next = put(next, r.id, 'in', v.in)
      if (v.out) next = put(next, r.id, 'out', v.out)
    }
    setUndo({ prev: drafts, text: `${targets.length}명에 ${text} 넣었어요`, day: d })
    setDrafts(next)
    setBump((b) => {
      const n = { ...b }
      for (const r of targets) n[r.id] = (n[r.id] ?? 0) + 1
      return n
    })
    setEditedAfterSend(true)
    haptic(12)
  }
  const applyOne = (r: SheetRow, v: { in: string; out: string }) => {
    setDrafts((prev) => {
      let next = put(prev, r.id, 'in', v.in)
      if (v.out) next = put(next, r.id, 'out', v.out)
      return next
    })
    setBump((b) => ({ ...b, [r.id]: (b[r.id] ?? 0) + 1 }))
    setEditedAfterSend(true)
  }

  useEffect(() => {
    if (!undo) return
    const t = setTimeout(() => setUndo(null), 5000)
    return () => clearTimeout(t)
  }, [undo])
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])

  const changedIds = Object.keys(drafts).filter((id) => byId.has(id) && !byId.get(id)!.paid)
  const dirty = changedIds.length > 0
  // 고친 게 있으면 새로고침·창 닫기 전에 한 번 물어봄
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  // 저장 결과: 성공이면 저장한 줄을 잠깐 초록으로 + 고친 것 비움
  useEffect(() => {
    if (!state) return
    if (state.ok) {
      const ids = sentRef.current
      setDrafts({})
      setOpen(new Set())
      setUndo(null)
      setOnlyChanged(false)
      setFlash(new Set(ids))
      setOkMsg(state.ok)
      const t1 = setTimeout(() => setFlash(new Set()), 1300)
      const t2 = setTimeout(() => setOkMsg(null), 6000)
      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
  }, [state])

  // 미리 보기 (고친 줄만 다시 계산)
  const preview = new Map<string, ReturnType<typeof merged> & { pay: ReturnType<typeof calcDay> }>()
  for (const id of changedIds) {
    const r = byId.get(id)!
    const m = merged(r, drafts[id], now)
    preview.set(id, { ...m, pay: calcDay(rule, m.t) })
  }
  const badIds = changedIds.filter((id) => {
    const d = drafts[id]
    return (Object.keys(d) as Field[]).some((f) => !okField(f, d[f] ?? '')) || preview.get(id)!.bad
  })
  const sumBefore = changedIds.reduce((s, id) => s + (basePay.get(id)?.gross ?? 0), 0)
  const sumAfter = changedIds.reduce((s, id) => s + (preview.get(id)?.pay.gross ?? 0), 0)
  const changedPeople = new Set(changedIds.map((id) => byId.get(id)!.uid)).size
  const changedDays = new Set(changedIds.map((id) => byId.get(id)!.date)).size

  const payload = JSON.stringify(
    changedIds.map((id) => {
      const d = drafts[id]
      const o: Record<string, string | number | null> = { id }
      if (d.in !== undefined && d.in.trim()) o.in = toTime(d.in) ?? d.in
      if (d.out !== undefined && d.out.trim()) o.out = toTime(d.out) ?? d.out
      if (d.brk !== undefined) o.brk = toNum(d.brk) ?? ''
      if (d.extra !== undefined) o.extra = toNum(d.extra) ?? 0
      if (d.ded !== undefined) o.ded = toNum(d.ded) ?? 0
      if (d.note !== undefined) o.note = d.note
      return o
    }),
  )

  const needle = q.trim().toLowerCase()
  const shown = rows.filter(
    (r) => (day === 'all' || r.date === day) && (!needle || r.name.toLowerCase().includes(needle)) && (!onlyChanged || changedIds.includes(r.id)),
  )
  const groups = dates.map((d) => [d, shown.filter((r) => r.date === d)] as const).filter(([, l]) => l.length > 0)
  const countOf = (d: string) => rows.filter((r) => r.date === d).length

  // Enter → 다음 칸 (보내지 않음)
  const nextCell = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const cells = [...document.querySelectorAll<HTMLInputElement>('[data-ts-cell]:not([disabled])')]
    const i = cells.indexOf(e.currentTarget)
    const n = cells[i + 1]
    if (n) {
      n.focus()
      n.select()
    } else e.currentTarget.blur()
  }
  const blurTime = (id: string, f: 'in' | 'out', v: string) => {
    const b = bases.get(id)?.[f] ?? ''
    if (v.trim() === '') return setField(id, f, b)
    const t = toTime(v)
    if (t) setField(id, f, t)
  }
  const goBad = () => {
    const el = document.querySelector<HTMLElement>('[data-ts-bad]')
    el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    el?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }

  if (!rows.length)
    return (
      <div className="card space-y-3 text-center" data-ts-empty>
        <p className="font-bold">아직 고칠 근무 기록이 없어요</p>
        <p className="text-sm text-mute">출석 체크에서 근무를 시작하면 여기에 날짜별로 모여요.</p>
        <Link href={backHref} className="btn-white btn-sm">
          출석 체크로
        </Link>
      </div>
    )

  return (
    <div className="space-y-3" data-ts>
      {/* 머리: 무엇을 하는 화면인지 + 날짜 칩 + 이름 찾기 */}
      <div className="card space-y-3 !pb-3.5">
        <div className="flex items-center gap-2">
          <Link href={backHref} scroll={false} className="chip !h-8 !px-2.5" data-ts-back aria-label="출석 체크로 돌아가기">
            ‹ 출석 체크
          </Link>
          <span className="min-w-0 flex-1 truncate text-right text-xs text-mute">
            기록 {rows.length}건 · {people}명 · {dates.length}일
          </span>
        </div>
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">근무 시간 한 번에 고치기</h2>
          <p className="mt-0.5 text-[13px] leading-snug text-sub">칸을 눌러 바로 고치고, 맨 아래 저장 한 번이면 끝나요.</p>
          <p className="mt-0.5 text-xs text-mute">숫자만 쳐도 돼요 · 930 → 09:30</p>
        </div>
        {dates.length > 1 && (
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" data-ts-days>
            {(['all', ...dates] as const).map((d) => {
              const on = day === d
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(on && d !== 'all' ? 'all' : d)}
                  aria-pressed={on}
                  data-ts-day-chip={d}
                  className={`chip !h-8 ${on ? '!bg-ink !text-white !ring-ink' : ''}`}
                >
                  {d === 'all' ? '전체' : fmtDate(d)}
                  <span className={`tabular-nums ${on ? 'opacity-80' : 'text-mute'}`}>{d === 'all' ? rows.length : countOf(d)}</span>
                </button>
              )
            })}
          </div>
        )}
        {(people >= 8 || dirty) && (
          <div className="flex items-center gap-2">
            {people >= 8 && (
              <label className="relative min-w-0 flex-1">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute">
                  <Icon name="search" />
                </span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="이름 찾기"
                  className="input !h-9 !py-0 !pl-9 text-sm"
                  data-ts-search
                  enterKeyHint="search"
                />
              </label>
            )}
            {dirty && (
              <button
                type="button"
                onClick={() => setOnlyChanged((v) => !v)}
                aria-pressed={onlyChanged}
                data-ts-only
                className={`chip !h-9 ${people >= 8 ? '' : 'ml-auto'} ${onlyChanged ? '!bg-amber-100 !text-amber-800 !ring-amber-300' : ''}`}
              >
                바뀐 것만
                <b key={changedIds.length} className="animate-pop tabular-nums [animation-duration:200ms] motion-reduce:animate-none">
                  {changedIds.length}
                </b>
              </button>
            )}
          </div>
        )}
      </div>

      {groups.length === 0 && (
        <p className="card text-center text-sm text-mute" data-ts-none>
          {onlyChanged ? '바뀐 기록이 없어요.' : `‘${q.trim()}’ 이름이 없어요.`}
        </p>
      )}

      {groups.map(([d, list]) => {
        const plan = jobDay(rule, d)
        const editable = list.filter((r) => !r.paid)
        const nChanged = list.filter((r) => changedIds.includes(r.id)).length
        return (
          <section key={d} className="space-y-2" data-ts-day={d}>
            <div className="px-1 pt-1">
              <div className="flex items-baseline gap-2">
                <h3 className="text-[15px] font-extrabold">{fmtDate(d)}</h3>
                <span className="min-w-0 flex-1 truncate text-xs text-mute">
                  예정 {hhmm(plan.start_time)}~{hhmm(plan.end_time)} · {list.length}명
                </span>
                {nChanged > 0 && (
                  <span key={nChanged} className="badge animate-pop bg-amber-100 text-amber-800 [animation-duration:200ms] motion-reduce:animate-none" data-ts-day-changed>
                    바뀜 {nChanged}
                  </span>
                )}
              </div>
              {editable.length > 0 && (
                <div className="mt-1.5 flex gap-1.5">
                  <button type="button" className="chip !h-8 flex-1 !px-2" onClick={() => applyMany(editable, planOf, '근로조건대로', d)} data-ts-plan-all>
                    모두 근로조건대로
                  </button>
                  <button type="button" className="chip !h-8 flex-1 !px-2" onClick={() => applyMany(editable, appOf, '앱 기록대로', d)} data-ts-app-all>
                    모두 앱 기록대로
                  </button>
                </div>
              )}
              {undo && undo.day === d && (
                <p className="mt-1.5 flex animate-[rise_0.2s_var(--ease-spring)_both] items-center gap-2 rounded-xl bg-ink px-3 py-1.5 text-xs font-semibold text-white motion-reduce:animate-none" data-ts-undo>
                  <span className="min-w-0 flex-1 truncate">✓ {undo.text}</span>
                  <button
                    type="button"
                    className="shrink-0 underline underline-offset-2"
                    onClick={() => {
                      setDrafts(undo.prev)
                      setUndo(null)
                    }}
                  >
                    되돌리기
                  </button>
                </p>
              )}
            </div>
            {list.map((r) => (
              <Row
                key={r.id}
                r={r}
                draft={drafts[r.id]}
                base={bases.get(r.id)!}
                before={basePay.get(r.id)!}
                pv={preview.get(r.id)}
                plan={planOf(r)}
                app={appOf(r)}
                open={open.has(r.id)}
                flash={flash.has(r.id)}
                bump={bump[r.id] ?? 0}
                bad={badIds.includes(r.id)}
                valOf={(f) => valOf(r.id, f)}
                onChange={(f, v) => setField(r.id, f, v)}
                onBlurTime={(f, v) => blurTime(r.id, f, v)}
                onApply={(v) => applyOne(r, v)}
                onToggle={() =>
                  setOpen((s) => {
                    const n = new Set(s)
                    if (n.has(r.id)) n.delete(r.id)
                    else n.add(r.id)
                    return n
                  })
                }
                onReset={() =>
                  setDrafts((p) => {
                    const n = { ...p }
                    delete n[r.id]
                    return n
                  })
                }
                onKey={nextCell}
              />
            ))}
          </section>
        )
      })}

      {/* 저장 줄: 바뀐 게 있을 때만 아래에 떠 있음 */}
      {dirty ? (
        <form
          action={formAction}
          onSubmit={() => {
            sentRef.current = changedIds
            setEditedAfterSend(false)
          }}
          className="sticky bottom-[calc(var(--tabbar-space)+8px)] z-20 animate-slide-up space-y-2 rounded-2xl bg-ink px-4 py-3 text-white shadow-xl [animation-duration:.25s] motion-reduce:animate-none sm:bottom-4"
          data-ts-bar
        >
          <input type="hidden" name="rows" value={payload} />
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">
              <b key={changedIds.length} className="inline-block animate-pop text-lg tabular-nums [animation-duration:200ms] motion-reduce:animate-none" data-ts-count>
                {changedIds.length}
              </b>
              건 바뀜
              <span className="ml-1.5 text-xs font-medium opacity-70">
                {changedPeople}명 · {changedDays}일
              </span>
            </p>
            <button
              type="button"
              className="shrink-0 px-1 py-1 text-xs font-semibold opacity-80"
              data-ts-reset-all
              onClick={() => {
                if (!armed) return setArmed(true)
                setDrafts({})
                setArmed(false)
                setUndo(null)
              }}
            >
              {armed ? '한 번 더 누르면 모두 지워요' : '모두 되돌리기'}
            </button>
          </div>
          <p className="truncate text-xs opacity-80" data-ts-sum>
            합계 {won(sumBefore)} → <b className="font-bold opacity-100">{won(sumAfter)}</b>
            {sumAfter !== sumBefore && (
              <span className={`ml-1 font-bold ${sumAfter > sumBefore ? 'text-emerald-300' : 'text-rose-300'}`}>({signed(sumAfter - sumBefore)})</span>
            )}
          </p>
          {badIds.length > 0 && (
            <button type="button" onClick={goBad} className="block w-full truncate text-left text-xs font-semibold text-amber-300" data-ts-bad-count>
              시각을 확인할 기록 {badIds.length}건 · 보기 ›
            </button>
          )}
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" name="tell" checked={tell} onChange={(e) => setTell(e.target.checked)} className="size-4 accent-brand-500" data-ts-tell />
            바뀐 시각을 근무자에게 알려요
          </label>
          <SubmitButton className="btn-primary w-full" pendingText="저장하는 중…" disabled={badIds.length > 0} track="근무 시간 한 번에 저장">
            {changedIds.length}건 저장하기
          </SubmitButton>
          {state?.error && !editedAfterSend && <FormMessage state={state} />}
        </form>
      ) : (
        okMsg && (
          <div
            role="status"
            className="sticky bottom-[calc(var(--tabbar-space)+8px)] z-20 flex animate-pop items-start gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xl [animation-duration:250ms] motion-reduce:animate-none sm:bottom-4"
            data-ts-ok
          >
            <span aria-hidden>✓</span>
            <span className="min-w-0 flex-1">{okMsg}</span>
          </div>
        )
      )}
    </div>
  )
}

/** 한 사람 · 하루 줄 (출근·종료 크게 · 나머지는 '더 보기') */
function Row({
  r,
  draft,
  base,
  before,
  pv,
  plan,
  app,
  open,
  flash,
  bump,
  bad,
  valOf,
  onChange,
  onBlurTime,
  onApply,
  onToggle,
  onReset,
  onKey,
}: {
  r: SheetRow
  draft?: Draft
  base: Record<Field, string>
  before: ReturnType<typeof calcDay>
  pv?: ReturnType<typeof merged> & { pay: ReturnType<typeof calcDay> }
  plan: { in: string; out: string }
  app: { in: string; out: string }
  open: boolean
  flash: boolean
  bump: number
  bad: boolean
  valOf: (f: Field) => string
  onChange: (f: Field, v: string) => void
  onBlurTime: (f: 'in' | 'out', v: string) => void
  onApply: (v: { in: string; out: string }) => void
  onToggle: () => void
  onReset: () => void
  onKey: (e: React.KeyboardEvent<HTMLInputElement>) => void
}) {
  const changed = !!draft && Object.keys(draft).length > 0
  const live = !r.clockOut
  const pay = pv?.pay ?? before
  const cur = { in: toTime(valOf('in')) ?? valOf('in'), out: toTime(valOf('out')) ?? valOf('out') }
  const showPlan = !r.paid && (cur.in !== plan.in || (cur.out !== plan.out && !(live && !cur.out)))
  const showApp = !r.paid && (cur.in !== app.in || (!!app.out && cur.out !== app.out))
  const extraInfo = [
    valOf('brk') !== '' && `휴게 ${toNum(valOf('brk')) ?? valOf('brk')}분`,
    (toNum(valOf('extra')) ?? 0) !== 0 && `추가 ${won(toNum(valOf('extra')) ?? 0)}`,
    (toNum(valOf('ded')) ?? 0) !== 0 && `공제 ${won(toNum(valOf('ded')) ?? 0)}`,
    valOf('note').trim() && '메모',
  ].filter(Boolean) as string[]
  const moreChanged = !!draft && (['brk', 'extra', 'ded', 'note'] as Field[]).some((f) => f in draft)
  const lostOt = pay.afterMin - pay.agreedOtMin

  const timeCell = (f: 'in' | 'out', label: string) => {
    const v = valOf(f)
    const isChanged = !!draft && f in draft
    const invalid = isChanged && !okField(f, v)
    const placeholder = f === 'out' && live ? '종료 전' : '00:00'
    return (
      <label className="block min-w-0">
        <span
          className={`flex h-12 items-center gap-2 rounded-[14px] border px-3 transition-colors duration-200 focus-within:ring-4 ${
            invalid
              ? 'border-rose-400 bg-rose-50 focus-within:ring-rose-200'
              : isChanged
                ? 'border-amber-300 bg-amber-50 focus-within:ring-amber-200'
                : 'border-line bg-white focus-within:border-brand-500 focus-within:ring-brand-500/15'
          }`}
        >
          <span className="shrink-0 text-xs font-semibold text-mute">{label}</span>
          <input
            value={v}
            disabled={r.paid}
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            placeholder={placeholder}
            aria-label={`${r.name} ${fmtDate(r.date)} ${label}`}
            aria-invalid={invalid}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const raw = e.target.value
              // 숫자 4개를 치면 바로 09:30 모양으로
              onChange(f, /^\d{4}$/.test(raw) && toTime(raw) ? toTime(raw)! : raw)
            }}
            onBlur={(e) => onBlurTime(f, e.target.value)}
            onKeyDown={onKey}
            className="w-full min-w-0 bg-transparent text-lg font-bold tabular-nums outline-none placeholder:text-[15px] placeholder:font-medium placeholder:text-mute/60 disabled:text-mute"
            data-ts-cell
            data-ts-in={f === 'in' ? '' : undefined}
            data-ts-out={f === 'out' ? '' : undefined}
          />
          {f === 'out' && pv?.nextDay && !invalid && (
            <span className="shrink-0 animate-pop rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-bold text-indigo-700 [animation-duration:200ms] motion-reduce:animate-none" data-ts-nextday>
              다음 날
            </span>
          )}
        </span>
        {isChanged && (
          <span className={`mt-0.5 block truncate px-1 text-[11px] ${invalid ? 'font-semibold text-rose-600' : 'text-amber-700'}`}>
            {invalid ? '예: 930 · 0930 · 09:30' : `예전 ${base[f] || (f === 'out' && live ? '근무 중' : '없음')}`}
          </span>
        )}
      </label>
    )
  }

  return (
    <div
      id={`ts-${r.id}`}
      className={`rounded-[18px] bg-white p-3 shadow-card ring-1 transition-[background-color,box-shadow] duration-300 ${
        flash ? 'bg-emerald-50 ring-emerald-300' : changed ? 'ring-amber-300' : 'ring-black/[0.04]'
      } ${r.paid ? 'opacity-70' : ''}`}
      data-ts-row={r.id}
      data-changed={changed ? '' : undefined}
      data-paid={r.paid ? '' : undefined}
      data-live={live ? '' : undefined}
      data-ts-bad={bad ? '' : undefined}
    >
      <div className="flex items-center gap-1.5">
        <b className="min-w-0 truncate text-[15px]">{r.name}</b>
        {r.paid ? (
          <span className="badge shrink-0 gap-0.5 bg-bg text-mute" data-ts-locked>
            <Icon name="lock" className="size-3" />
            지급 완료
          </span>
        ) : live ? (
          <span className="badge shrink-0 gap-1 bg-emerald-50 text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            근무 중
          </span>
        ) : (
          (r.adjIn || r.adjOut) && <span className="badge shrink-0 bg-sky-50 text-sky-700">고친 기록</span>
        )}
        <span className="ml-auto shrink-0 text-right text-xs tabular-nums text-mute" data-ts-pay>
          {pay.incomplete && !pv?.t.clock_out ? (
            '퇴근하면 계산'
          ) : (
            <>
              {minutesText(pay.paidMin)} · <b className="text-ink">{won(pay.gross)}</b>
            </>
          )}
        </span>
      </div>

      <div key={bump} className={`mt-2 grid grid-cols-2 gap-2 ${bump ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}>
        {timeCell('in', '출근')}
        {timeCell('out', '종료')}
      </div>

      {pv && (pv.future || pv.bad || pay.gross !== before.gross || lostOt > 0) && (
        <div className="mt-1.5 space-y-0.5 px-1 text-xs" data-ts-note>
          {pay.gross !== before.gross && (
            <p className="truncate">
              <span className="text-mute">{won(before.gross)} → </span>
              <b>{won(pay.gross)}</b>
              <b className={`ml-1 ${pay.gross > before.gross ? 'text-emerald-600' : 'text-rose-600'}`}>{signed(pay.gross - before.gross)}</b>
            </p>
          )}
          {pv.bad && <p className="font-semibold text-rose-600">출근이 종료보다 늦어요</p>}
          {pv.future && <p className="text-amber-700">종료 {pv.futureAt}이 아직 안 와서 근무 중 그대로 둬요</p>}
          {lostOt > 0 && !pv.future && <p className="text-amber-700">종료 뒤 {minutesText(lostOt)}은 연장 인정해야 계산돼요</p>}
        </div>
      )}

      {!r.paid && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {showPlan && (
            <button type="button" onClick={() => onApply(plan)} className="chip !h-7 !px-2.5 !text-xs" data-ts-plan>
              예정 {plan.in}~{plan.out}
            </button>
          )}
          {showApp && (
            <button type="button" onClick={() => onApply(app)} className="chip !h-7 !px-2.5 !text-xs" data-ts-app>
              앱 기록 {app.in}~{app.out || '근무 중'}
            </button>
          )}
          {changed && (
            <button type="button" onClick={onReset} className="chip !h-7 !px-2.5 !text-xs !text-amber-800" data-ts-reset>
              ↺ 되돌리기
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className={`ml-auto flex h-7 max-w-full min-w-0 items-center gap-1 rounded-full px-1.5 text-xs font-semibold ${moreChanged ? 'text-amber-700' : 'text-sub'}`}
            data-ts-more
          >
            <span className="truncate">{extraInfo.length ? extraInfo.join(' · ') : '휴게·추가지급·메모'}</span>
            <span aria-hidden className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}>
              ›
            </span>
          </button>
        </div>
      )}
      {r.paid && extraInfo.length > 0 && <p className="mt-1.5 truncate px-1 text-xs text-mute">{extraInfo.join(' · ')}</p>}

      {open && !r.paid && (
        <div className="mt-2 grid animate-slide-down grid-cols-3 gap-2 [animation-duration:200ms] motion-reduce:animate-none" data-ts-more-box>
          {(
            [
              ['brk', '휴게(분)', valOf('brk') === '' ? `자동 ${pay.breakMin}` : '0'],
              ['extra', '추가지급', '0'],
              ['ded', '공제', '0'],
            ] as const
          ).map(([f, label, ph]) => {
            const isChanged = !!draft && f in draft
            const invalid = isChanged && !okField(f, valOf(f))
            return (
              <label key={f} className="block min-w-0">
                <span className="mb-0.5 block truncate px-1 text-[11px] font-semibold text-mute">{label}</span>
                <input
                  value={valOf(f)}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={ph}
                  aria-invalid={invalid}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => onChange(f, e.target.value)}
                  onKeyDown={onKey}
                  className={`input !h-10 !px-2.5 !py-0 text-[15px] tabular-nums ${invalid ? '!border-rose-400 !bg-rose-50' : isChanged ? '!border-amber-300 !bg-amber-50' : ''}`}
                  data-ts-cell
                  {...{ [`data-ts-${f}`]: '' }}
                />
              </label>
            )
          })}
          <label className="col-span-3 block min-w-0">
            <input
              value={valOf('note')}
              maxLength={300}
              autoComplete="off"
              placeholder="메모"
              onChange={(e) => onChange('note', e.target.value)}
              onKeyDown={onKey}
              className={`input !h-10 !py-0 text-sm ${draft && 'note' in draft ? '!border-amber-300 !bg-amber-50' : ''}`}
              data-ts-cell
              data-ts-note-input
            />
          </label>
        </div>
      )}
    </div>
  )
}
