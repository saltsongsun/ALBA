'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { copyTemplateHere, restoreDefaultTemplatesHere, saveJob } from '@/app/actions/admin'
import type { OtherTpl } from '@/lib/otherTemplates'
import { won } from '@/lib/format'
import { estimateDay, MIN_WAGE_2026, type PayRule } from '@/lib/pay'
import { MIN_WAGE_2027, reaches2027, WAGE_2027_FROM } from '@/lib/wage2027' // ✏️ 정기 개선 2026-12-30 06:35: 2027년 최저임금 안내 (새 파일 · 저장 막는 기준은 그대로) · ✏️ 2027-01-02 03:35: WAGE_2027_FROM 더함 (예전: { MIN_WAGE_2027, reaches2027 })
// ✏️ 사용자 요청 2026-12-30 ("그렇게 바꾸자"): 이제 서버도 2027년 근무일이 있으면 10,700원 기준으로 저장을 막아요 — 위 줄의 '저장 막는 기준은 그대로'는 예전 설명
import { fmtDate, kstDate, minutesText } from '@/lib/time'
import { headcountTbd, JOB_FIELDS, shows } from '@/lib/jobFields'
import { mapLinks } from '@/lib/map'
import { checkCoords, parseCoords, walkMin } from '@/lib/coords' // ✏️ 정기 개선 2026-12-15 22:35: 지도 링크·도분초 좌표 붙여넣기 · 한국 밖 좌표 확인 · 반경 걸어서 몇 분 (새 파일)
import type { Job, JobCondition } from '@/lib/types'
import Fold from './Fold'
import TraitPicker from './TraitPicker' // ✏️ 사용자 요청 2026-12-22: 공고 '일 특징' 칩 (새 파일)
import { splitTraits } from '@/lib/traits' // ✏️ 사용자 요청 2026-12-22
import { ROLE_MAX, ROLE_SUGGEST, splitRole } from '@/lib/roles' // ✏️ 사용자 요청 2026-12-22 (#187): 역할
import { isEndOpen, withoutEndOpen } from '@/lib/endOpen' // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '행사 끝날 때까지' (새 파일)
import { onPhoneInput, phoneShown } from './phoneTyping'
import type { RecentJobValues, RecentTime, RecentPay } from '@/lib/recent-job' // ✏️ 정기 개선 2026-12-30 14:35: RecentTime 더함 (예전: RecentJobValues만) · ✏️ 정기 개선 2027-01-01 16:35: RecentPay 더함 ('최근 급여' 칩)
import { FormMessage, keepInputs, SubmitButton } from './ui'
import UnsavedBar from './UnsavedBar'
import HashFocus from './HashFocus' // ✏️ 정기 개선 2026-12-02 10:36: 집결 칸으로 오면 가운데로·테두리 (기존 부품)
import DateQuick from './DateQuick' // ✏️ 정기 개선 2026-12-13 07:35: 새 공고 — 날짜 빠른 고르기 칩 (새 부품)
import SameDayJobs, { type DayJob } from './SameDayJobs' // ✏️ 정기 개선 2026-12-18 21:35: 같은 날 다른 행사 (새 부품)
import { ChangePill, ChangePreview, changesOf, sendState } from './JobChangePreview' // ✏️ 정기 개선 2026-12-10 15:35: 공고 수정 — 바뀐 내용·알림 받을 사람 미리 보기 (새 부품)
import HolidayInRange from './HolidayInRange' // ✏️ 정기 개선 2026-12-31 12:35: 고른 날짜 안 공휴일 한 줄 (새 부품)
import DayTimesField from './DayTimesField' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 다른 시간 (새 부품)
import RequiredJump from './RequiredJump' // ✏️ 정기 개선 2027-01-02 20:35: 접힌 칸 안 빈 필수 칸·잘못된 칸 → 펼치고 그 칸으로 (새 부품)

// ✏️ 정기 개선 2026-12-09 14:35: gaps — 서식에 빠진 꼭 넣을 칸 이름 (근로·용역계약서만 · 서버가 계산) · 예전: gaps 없음
type Tpl = { id: string; title: string; kind: string; is_default: boolean; gaps?: string[] }

// 자주 쓰는 근무 조건 (누르면 바로 한 줄 추가, 회색 글씨는 예시)
const CONDITION_PRESETS: { label: string; hint: string }[] = [
  { label: '휴게 시간', hint: '12:00~13:00 점심, 15:00 10분' },
  { label: '식사', hint: '점심 도시락 제공' },
  { label: '교통', hint: '셔틀버스 08:00 OO역 2번 출구' },
  { label: '주차', hint: '행사장 주차 가능 (무료)' },
  { label: '숙박', hint: '2인 1실 제공' },
  { label: '우천 시', hint: '취소되면 전날 문자로 안내' },
  { label: '우대', hint: '행사 스태프 경험자' },
  { label: '나이', hint: '만 18세 이상' },
]

type ConditionRow = JobCondition & { key: number; hint?: string }

/**
 * 공고에 보일 내용: 기본 항목(휴게·공제 등)은 켜고 끄고, 필요한 조건은 더하고 빼기.
 * 기본 항목을 끄면 공고 화면·홈 공고 카드·모집 문구에서 빠짐 (근로계약서에는 영향 없음)
 */
// 인원(남은 자리) 보이기는 '모집 인원' 칸 바로 아래에서 켜고 끔 (숫자를 넣는 자리에서 바로 정하게) → 이 목록에서는 뺌
const POSTING_FIELDS = JOB_FIELDS.filter((f) => f.key !== 'headcount')

function PostingEditor({ initial, hidden, recent = [] }: { initial: JobCondition[]; hidden: string[]; recent?: JobCondition[] }) {
  const [shown, setShown] = useState(() => new Set<string>(POSTING_FIELDS.map((f) => f.key).filter((k) => shows({ hidden_fields: hidden }, k))))
  const [rows, setRows] = useState<ConditionRow[]>(() => initial.map((c, i) => ({ ...c, key: i })))
  const nextKey = useRef(initial.length)
  const focusRef = useRef<string | null>(null)

  // 새 줄을 넣으면 바로 입력할 수 있게 (예시 조건은 내용 칸, 직접 추가는 이름 칸)
  useEffect(() => {
    if (!focusRef.current) return
    document.querySelector<HTMLInputElement>(focusRef.current)?.focus()
    focusRef.current = null
  }, [rows])

  const add = (label = '', hint = '') => {
    const key = nextKey.current++
    focusRef.current = `[data-cond="${key}-${label ? 'value' : 'label'}"]`
    setRows((r) => [...r, { key, label, value: '', hint }])
  }
  const change = (key: number, field: 'label' | 'value', v: string) => setRows((r) => r.map((x) => (x.key === key ? { ...x, [field]: v } : x)))
  const used = new Set(rows.map((r) => r.label.trim()))
  const saved = rows.map((r) => ({ label: r.label.trim(), value: r.value.trim() })).filter((c) => c.label && c.value)
  const toggle = (key: string, on: boolean) =>
    setShown((s) => {
      const next = new Set(s)
      if (on) next.add(key)
      else next.delete(key)
      return next
    })
  // 새 공고: 지난 공고 조건을 한 번에 (같은 이름 줄이 있으면 빈 내용만 채움 · 새 줄은 톡 나타남)
  const filledRef = useRef<number[]>([])
  const loadRecent = () => {
    const next = [...rows]
    const filled: number[] = []
    for (const c of recent) {
      const i = next.findIndex((x) => x.label.trim() === c.label)
      if (i < 0) next.push({ key: nextKey.current++, label: c.label, value: c.value })
      else if (!next[i].value.trim()) {
        next[i] = { ...next[i], value: c.value }
        filled.push(next[i].key)
      }
    }
    filledRef.current = filled
    setRows(next)
  }
  // 이미 있던 줄의 빈 내용을 채웠으면 그 칸이 한 번 반짝 (새 줄은 톡 나타남 · 움직임 줄이기면 없음)
  useEffect(() => {
    for (const key of filledRef.current) {
      const el = document.querySelector<HTMLElement>(`[data-cond="${key}-value"]`)
      if (el) el.dataset.filled = String(Date.now())
    }
    filledRef.current = []
  }, [rows])
  // 법정 휴게 문구 대신 직접 쓰기: 기본 휴게를 끄고 '휴게 시간' 조건 줄로
  const writeBreak = () => {
    toggle('break', false)
    const existing = rows.find((r) => r.label.trim() === '휴게 시간')
    if (existing) document.querySelector<HTMLInputElement>(`[data-cond="${existing.key}-value"]`)?.focus()
    else add('휴게 시간', CONDITION_PRESETS[0].hint)
  }

  return (
    <Fold
      title="공고에 보일 내용"
      summary={[
        shown.size === POSTING_FIELDS.length ? '기본 항목 모두 보임' : `기본 항목 ${POSTING_FIELDS.length - shown.size}개 숨김`,
        saved.length ? `추가 조건 ${saved.map((c) => c.label).join(', ')}` : recent.length ? `지난 공고 조건 ${recent.length}개 불러오기` : '',
      ]
        .filter(Boolean)
        .join(' · ')}
    >
      <p className="hint">기본 항목은 켜고 끌 수 있고, 필요한 조건은 아래에 더하세요. 공고 화면과 단톡방 모집 문구에 그대로 나옵니다.</p>

      <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
        {POSTING_FIELDS.map((f) => {
          const on = shown.has(f.key)
          return (
            <li key={f.key} className="flex items-center gap-3 px-3.5 py-2.5">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input type="checkbox" name="show_fields" value={f.key} checked={on} onChange={(e) => toggle(f.key, e.target.checked)} className="peer sr-only" />
                {/* 켜고 끄는 스위치 */}
                <span
                  aria-hidden
                  className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500/40 ${on ? 'bg-brand-600' : 'bg-line'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200 ${on ? 'translate-x-4' : ''}`} />
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm font-semibold transition-colors ${on ? 'text-ink' : 'text-mute line-through'}`}>{f.label}</span>
                  <span className="block text-xs text-mute">{f.hint}</span>
                </span>
              </label>
              {f.key === 'break' && (
                <button type="button" className="chip h-8 px-3 text-xs" onClick={writeBreak}>
                  직접 쓰기
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <p className="text-sm font-semibold text-sub">추가 조건</p>
      {/* 지난 공고와 거의 같은 조건(휴게·식사·교통…)을 다시 치지 않게 — 누르면 ✓ */}
      <RecentChips
        name="conditions"
        label="최근"
        items={recent.length ? [{ key: 'last', text: `지난 공고 조건 ${recent.length}개 · ${recent.map((c) => c.label).join(', ')}` }] : []}
        onPick={loadRecent}
      />
      {rows.length > 0 && (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.key} className="flex animate-pop items-center gap-2">
              <input
                aria-label="조건 이름"
                data-cond={`${r.key}-label`}
                className="input w-24 shrink-0 py-2 text-sm font-semibold sm:w-32"
                value={r.label}
                maxLength={20}
                placeholder="조건"
                onChange={(e) => change(r.key, 'label', e.target.value)}
              />
              <input
                aria-label={`${r.label || '조건'} 내용`}
                data-cond={`${r.key}-value`}
                className="input flex-1 py-2 text-sm"
                value={r.value}
                maxLength={100}
                placeholder={r.hint || '내용'}
                onChange={(e) => change(r.key, 'value', e.target.value)}
              />
              <button
                type="button"
                aria-label={`${r.label || '조건'} 빼기`}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-mute transition hover:bg-rose-50 hover:text-rose-600 active:scale-90"
                onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-1.5">
        {CONDITION_PRESETS.filter((p) => !used.has(p.label)).map((p) => (
          <button
            key={p.label}
            type="button"
            className="rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-sub transition hover:border-brand-500 hover:text-brand-700 active:scale-95"
            onClick={() => add(p.label, p.hint)}
          >
            ＋ {p.label}
          </button>
        ))}
        <button type="button" className="rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-semibold text-brand-700 transition active:scale-95" onClick={() => add()}>
          ＋ 직접 추가
        </button>
      </div>
      <input type="hidden" name="conditions" value={JSON.stringify(saved)} />
    </Fold>
  )
}

/** 분 → '8시간' · '7.5시간' */
const hoursOf = (m: number) => `${Number((m / 60).toFixed(1))}시간`

// ✏️ 정기 개선 2026-12-15 18:35: 급여 칸 아래 주휴 안내 한 줄용 (새로 더함 · 계산 규칙은 바꾸지 않고 보여 주기만)
//   lib/weekly는 서버 전용이라 같은 숫자를 여기 둠: WEEKLY_MIN_CONTRACT_DAYS 7일 · WEEKLY_MIN_MINUTES 15시간 · 하루 소정 8시간까지
//   · 기간 7일 미만 → 'brief' (이 공고만으론 주휴 없음)
//   · 7일 이상 → 그 주 일요일까지 이어지는 주 가운데 근무일이 가장 많은 주 × 하루 시간(8시간까지)이 15시간 이상이면 'maybe', 아니면 'short'
function weeklyHint(sd: string, ed: string, spanDays: number, paidMin: number): { kind: 'brief' | 'maybe' | 'short'; best: number } | null {
  if (!sd) return null
  if (spanDays < 7) return { kind: 'brief', best: 0 }
  if (!(paidMin > 0)) return null
  const day = 86_400_000
  const t1 = Date.parse(ed)
  let best = 0
  for (let t = Date.parse(sd); t <= t1; ) {
    const sunday = t + (6 - ((new Date(t).getUTCDay() + 6) % 7)) * day
    if (sunday <= t1) best = Math.max(best, Math.round((sunday - t) / day) + 1)
    t = sunday + day
  }
  const weekMin = best * Math.min(480, paidMin)
  return { kind: weekMin >= 900 ? 'maybe' : 'short', best: weekMin }
}

// ✏️ 정기 개선 2026-12-30 14:35 — 새 부품: 값이 바뀌면 그 글자가 0.2초 톡 (예: 시각을 고쳐 '휴게 빼고 n시간'이 달라질 때 — 바뀐 걸 눈으로 바로 알게)
//   처음 그릴 때·빈 값에서 처음 채워질 때는 그대로 · 움직임 줄이기면 없음 · 글자는 그대로 (안에 span만 더함)
function PopOnChange({ value, children }: { value: string; children: React.ReactNode }) {
  const seen = useRef<string | null>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (seen.current && value && seen.current !== value) setN((x) => x + 1)
    seen.current = value
  }, [value])
  return (
    <span key={n} className={n ? 'inline-block animate-pop [animation-duration:200ms] motion-reduce:animate-none' : undefined} data-pop-change={n ? '' : undefined}>
      {children}
    </span>
  )
}

// ✏️ 정기 개선 2026-12-30 14:35 — 새로 추가: '최근 시간' 칩 글자 ('09:00~18:00' · 밤샘은 '22:00~다음날 06:00' · 끝날 때까지 공고는 '10:00~끝날 때까지')
const timeChipText = (t: RecentTime) => (t.open ? `${t.start}~끝날 때까지` : t.end <= t.start ? `${t.start}~다음날 ${t.end}` : `${t.start}~${t.end}`)

function Field({ label, children, hint, warn, className = '' }: { label: string; children: React.ReactNode; hint?: React.ReactNode; warn?: boolean; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className={`hint ${warn ? 'font-semibold text-amber-700' : ''}`} data-warn={warn ? '' : undefined}>{hint}</p>}
    </div>
  )
}

// ✏️ 정기 개선 2026-12-30 06:35 — 새 부품: 2027년 최저임금 안내 한 줄 (1/1부터 시급 10,700원 · 알려 주기만, 저장 막는 기준은 2026년 그대로)
//   낮으면: 노란 줄 + '…원으로 맞추기' (누르면 그 칸에 값만 넣고 칸이 0.7초 초록 테두리 — 기존 put·flash) · 맞춘 뒤: '✓ … 저장해야 바뀌어요' (pop 0.25초)
//   줄이 나올 때 pop 0.2초 · 움직임 줄이기면 움직임 없이
function Wage27Line({ low, daily, onFix }: { low: { name: string; to: number; label: string } | null; daily: number; onFix: (name: string, to: number) => void }) {
  const [fixed, setFixed] = useState(false)
  const lowKey = low ? `${low.name}:${low.to}` : ''
  useEffect(() => {
    if (lowKey) setFixed(false)
  }, [lowKey])
  if (low)
    return (
      <div
        id="wage-2027"
        role="status"
        data-wage27="low"
        className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[13px] leading-snug text-amber-800 ring-1 ring-amber-200 animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none"
      >
        {/* 글은 한 줄을 다 쓰고 버튼은 아래 줄로 (360px에서 '2027년 / 근무일이…'처럼 4줄로 쪼개지지 않게) */}
        <span className="min-w-0 basis-full break-keep">
          📅 2027년 근무일이 있어요 · 1/1부터{' '}
          <span className="whitespace-nowrap">
            최저 시급 <b className="font-bold">{MIN_WAGE_2027.toLocaleString()}원</b>
          </span>
          {daily > 0 && <span className="text-amber-700"> (이 시간이면 일급 {daily.toLocaleString()}원 이상)</span>}
          {/* ✏️ 사용자 요청 2026-12-30: 이제 서버가 2027년 최저보다 낮으면 저장을 막아서 한 마디 더 (새로 추가 · 앞 글은 그대로) */}
          {' '}
          <span data-wage27-must className="whitespace-nowrap font-semibold text-amber-900">
            · 맞춰야 저장돼요
          </span>
        </span>
        <button
          type="button"
          data-wage27-fix
          onClick={() => {
            onFix(low.name, low.to)
            setFixed(true)
          }}
          className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-300 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
        >
          {low.label}으로 맞추기
        </button>
      </div>
    )
  if (fixed)
    return (
      <p role="status" data-wage27="ok" className="mt-2 text-xs font-semibold text-emerald-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
        ✓ 2027년 최저임금에 맞췄어요 · 저장해야 바뀌어요
      </p>
    )
  return null
}

// ✏️ 정기 개선 2027-01-02 03:35 — 새 부품: 새 공고 시급을 회사 기본값 대신 오늘 최저로 올려 넣었다는 한 줄
//   '✓ 2027년 최저 10,700원으로 넣었어요 ·' + '회사 기본 10,320원' (두 덩이 · 360px에서는 덩이 사이에서만 줄바꿈 · '·'는 앞 덩이 끝에 붙어 줄 맨 앞에 안 옴)
//   시급을 고치면 사라짐 (부모가 값 비교) · 나올 때 pop 0.25초 · 움직임 줄이기면 움직임 없이 · 회사 설정은 그대로 (관리자 홈 '회사 기본 시급' 할 일이 안내)
function WageRaisedLine({ to, from }: { to: number; from: number }) {
  return (
    <p role="status" data-wage-raised className="mt-2 text-xs leading-snug text-emerald-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
      {/* 360px에서 두 줄이 되면 '·'가 줄 맨 앞에 오지 않게 앞 덩이 끝에 붙임 */}
      <span className="whitespace-nowrap font-semibold">
        ✓ {to === MIN_WAGE_2027 ? '2027년 ' : ''}최저 {to.toLocaleString()}원으로 넣었어요<span className="font-normal text-sub"> ·</span>
      </span>{' '}
      <span className="whitespace-nowrap text-sub">회사 기본 {from.toLocaleString()}원</span>
    </p>
  )
}

// ✏️ 정기 개선 2026-12-30 21:35 — 새 부품: 저장이 '2027년 최저임금'으로 막혔을 때 오류 상자 바로 아래에서 고치기
//   · 오류 글이 '2027년 근무일이 있어요'로 시작하고 지금 값도 낮을 때만: '시급 10,700원으로 맞추기' (기존 put — 값만 넣고 칸 초록 테두리)
//     + '급여 칸 보기 ›' (#wage-2027 — 접힌 급여 칸을 열고 그 줄로 · 기존 HashFocus · 이미 #wage-2027이면 한 번 지웠다 다시 넣어 또 움직임)
//   · 맞춘 뒤: '✓ … 맞췄어요 · 다시 저장해 주세요' (pop 0.25초) · 다시 저장해 결과가 바뀌면 처음 상태로
//   · 나올 때 pop 0.2초 · 움직임 줄이기면 움직임 없이 · 서버 확인·저장 규칙은 그대로 (오류 글·저장 버튼도 그대로)
function SaveFix27({
  state,
  low,
  onFix,
}: {
  state: { error?: string } | null | undefined
  low: { name: string; to: number; label: string } | null
  onFix: (name: string, to: number) => void
}) {
  const [fixed, setFixed] = useState<string | null>(null)
  useEffect(() => {
    setFixed(null)
  }, [state])
  if (!state?.error?.startsWith('2027년 근무일이 있어요')) return null
  if (fixed)
    return (
      <p className="mt-1.5 rounded-2xl bg-white/95 p-1.5 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-sm" data-save-fix27="ok">
        <span role="status" className="inline-flex rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm ring-1 ring-emerald-200 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
          ✓ {fixed}으로 맞췄어요 · 다시 저장해 주세요
        </span>
      </p>
    )
  if (!low) return null
  return (
    <div data-save-fix27 className="mt-1.5 flex flex-wrap items-center gap-2 rounded-2xl bg-white/95 p-1.5 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-sm animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none">
      <button
        type="button"
        data-save-fix27-btn
        onClick={() => {
          onFix(low.name, low.to)
          setFixed(low.label)
        }}
        className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm ring-1 ring-rose-300 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
      >
        {low.label}으로 맞추기
      </button>
      <a
        href="#wage-2027"
        data-save-fix27-go
        onClick={(e) => {
          // 접힌 급여 칸은 먼저 펼치고, 펼쳐지는 0.28초(globals.css details-content)가 끝난 뒤 주소를 바꿔 내려감
          // (펼치는 중에 바로 주소를 바꾸면 브라우저가 칸만 열고 화면은 안 내려감) · 이미 주소 끝이 #wage-2027이면 한 번 지우고 다시 넣어 같은 움직임(테두리)
          e.preventDefault()
          let opened = false
          for (let up = document.getElementById('wage-2027')?.parentElement; up; up = up.parentElement)
            if (up instanceof HTMLDetailsElement && !up.open) {
              up.open = true
              opened = true
            }
          const go = () => {
            if (location.hash === '#wage-2027') history.replaceState(history.state, '', location.pathname + location.search)
            location.hash = 'wage-2027'
          }
          if (opened) setTimeout(go, 320)
          else go()
        }}
        className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-sm ring-1 ring-rose-200 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
      >
        급여 칸 보기 ›
      </a>
    </div>
  )
}

// ✏️ 정기 개선 2026-12-09 14:35: warn — 노란 한 줄 (서식에 꼭 넣을 칸이 빠졌을 때) · 예전: warn 없음
function Check({ name, value, label, defaultChecked, hint, warn }: { name: string; value?: string; label: string; defaultChecked?: boolean; hint?: string; warn?: string }) {
  return (
    <label className="flex items-start gap-2.5">
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="mt-0.5 size-5 shrink-0 accent-brand-600" />
      <span className="min-w-0 text-sm">
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-xs text-mute">{hint}</span>}
        {warn && (
          <span className="block text-xs font-semibold break-keep text-amber-700" data-tpl-gap-warn={value}>
            {/* ' · ' 뒤(어디서 고치는지)는 한 덩어리로 줄바꿈 (360px에서 '서류 / 메뉴에서'처럼 갈라지지 않게) */}
            {warn.split(' · ')[0]}
            {warn.includes(' · ') && (
              <>
                {' · '}
                <span className="whitespace-nowrap">{warn.split(' · ').slice(1).join(' · ')}</span>
              </>
            )}
          </span>
        )}
      </span>
    </label>
  )
}

/**
 * ✏️ 정기 개선 2026-11-27 13:36: 새 공고 · 이 회사의 지난 공고는 켜 둔 체크를 지금 안 켰을 때 '지난 공고는 켜 뒀어요 · 똑같이 켜기'
 * 누르면 체크가 켜지고 '✓ 지난 공고처럼 켰어요'로 바뀜 (0.25초 톡 · 움직임 줄이기면 그냥 바뀜) · 직접 켜면 사라지고, 다시 끄면 다시 보임 · 기본값은 그대로
 */
function SameAsLast({ name, formRef, onPick }: { name: string; formRef: React.RefObject<HTMLFormElement | null>; onPick: (el: HTMLInputElement) => void }) {
  const [st, setSt] = useState<'ask' | 'done' | 'hide'>('ask')
  useEffect(() => {
    const el = formRef.current?.elements.namedItem(name)
    if (!(el instanceof HTMLInputElement)) return
    const sync = () => setSt((s) => (!el.checked ? 'ask' : s === 'done' ? 'done' : 'hide'))
    sync()
    el.addEventListener('change', sync)
    return () => el.removeEventListener('change', sync)
  }, [name, formRef])
  if (st === 'hide') return null
  if (st === 'done')
    return (
      <p className="-mt-1.5 ml-[30px] animate-pop text-xs font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-same-as-last-done={name}>
        ✓ 지난 공고처럼 켰어요
      </p>
    )
  return (
    <button
      type="button"
      className="-mt-1.5 ml-[30px] flex max-w-[calc(100%-30px)] flex-wrap items-center gap-x-1 rounded-full bg-brand-50 px-3 py-1.5 text-left text-xs text-brand-700 transition duration-150 active:scale-95 motion-reduce:transition-none"
      onClick={() => {
        const el = formRef.current?.elements.namedItem(name)
        if (!(el instanceof HTMLInputElement) || el.checked) return
        setSt('done')
        el.click() // 진짜 클릭처럼 (폼 미리보기·고친 것 표시가 함께 따라옴)
        onPick(el)
      }}
      data-same-as-last={name}
    >
      <span>지난 공고는 켜 뒀어요</span>
      <b className="whitespace-nowrap">· 똑같이 켜기</b>
    </button>
  )
}

/**
 * ✏️ 정기 개선 2026-12-11 18:35: 회사 설정이 '상시 5인 이상'인데 이 공고(시급제)의 연장·야간 가산수당을 끄면 한 줄 + '다시 켜기' (새로 추가)
 * - 끈 채로 저장해도 막지 않음 (공고마다 사정이 있을 수 있어서) · 켜져 있거나 회사가 5인 미만이면 안 보임
 * - 다시 켜면 '✓ 다시 켰어요' (0.25초 톡) · 직접 켜도 사라지고, 다시 끄면 다시 보임 · 줄은 0.2초 톡 · 움직임 줄이기면 없음
 * - 급여·가산수당 계산 규칙은 그대로 (체크만 켬)
 */
function PremiumOff({ formRef, onPick }: { formRef: React.RefObject<HTMLFormElement | null>; onPick: (el: HTMLInputElement) => void }) {
  const [st, setSt] = useState<'off' | 'back' | 'hide'>('hide')
  useEffect(() => {
    const el = formRef.current?.elements.namedItem('premium_enabled')
    if (!(el instanceof HTMLInputElement)) return
    const sync = () => setSt((s) => (!el.checked ? 'off' : s === 'back' ? 'back' : 'hide'))
    sync()
    el.addEventListener('change', sync)
    return () => el.removeEventListener('change', sync)
  }, [formRef])
  if (st === 'hide') return null
  if (st === 'back')
    return (
      <p className="-mt-1.5 ml-[30px] animate-pop text-xs font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-premium-back>
        ✓ 다시 켰어요
      </p>
    )
  return (
    <div
      className="-mt-1.5 ml-[30px] flex animate-pop flex-wrap items-center gap-x-2 gap-y-1 [animation-duration:200ms] motion-reduce:animate-none"
      data-premium-off
    >
      <p className="min-w-0 text-xs font-semibold break-keep text-amber-700">
        회사 설정은 ‘5인 이상’이에요 · <span className="whitespace-nowrap">끄면 연장·야간 50%가 빠져요</span>
      </p>
      <button
        type="button"
        className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-300 transition duration-150 active:scale-95 motion-reduce:transition-none"
        onClick={() => {
          const el = formRef.current?.elements.namedItem('premium_enabled')
          if (!(el instanceof HTMLInputElement) || el.checked) return
          setSt('back')
          el.click() // 진짜 클릭처럼 (하루 금액·저장 바가 함께 따라옴)
          onPick(el)
        }}
        data-premium-on
      >
        다시 켜기
      </button>
    </div>
  )
}

// ✏️ 정기 개선 2026-12-15 22:35 — 새 부품: 허용 반경 빠른 고르기 (100·300·500m·1km) + 지금 반경이 걸어서 몇 분인지
//   · 누르면 '허용 반경' 칸 값만 바뀜 (고친 것으로 쳐서 나갈 때 한 번 멈춤) · 지금 값과 같은 칩은 진하게 · 누른 칩 ✓ 0.2초 톡 (움직임 줄이기면 그냥)
const RADII = [100, 300, 500, 1000]
function RadiusQuick({ value, formRef, onPick }: { value: string; formRef: React.RefObject<HTMLFormElement | null>; onPick: (el: HTMLInputElement) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const n = Number(value)
  const okN = value.trim() !== '' && Number.isFinite(n) && n >= 50 && n <= 5000
  const m = (r: number) => (r >= 1000 ? `${r / 1000}km` : `${r}m`)
  return (
    // ✏️ 정기 개선 2026-12-31 06:35: 360px에서 '1km'가 둘째 줄로 내려가던 것 → 이름 + 칩 4개를 한 줄 칸 나눔(칩 같은 너비)으로 · 걸어서 줄은 다음 줄 전체
    //   (예전: flex flex-wrap items-center gap-1.5 · 칩 px-3 · 걸어서 줄 basis-full) · 칩 글자·data-*·누르는 동작은 그대로 · 360px보다 좁으면 간격 4px ('✓ 1km'도 안 잘리게)
    <div className="-mt-1 grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-1 min-[360px]:gap-1.5" data-radius-quick>
      <span className="shrink-0 pr-0.5 text-xs font-semibold text-mute">반경</span>
      {RADII.map((r) => {
        const on = okN && n === r
        return (
          <button
            key={r}
            type="button"
            aria-pressed={on}
            data-radius={r}
            // ✏️ 정기 개선 2026-12-31 06:35: 칸 너비에 맞춰 가운데 · 줄바꿈 없음 · 360px보다 좁으면 옆 여백 2px (예전: px-3 · 글자 길이만큼)
            className={`min-w-0 whitespace-nowrap rounded-full border px-0.5 py-1.5 text-center min-[360px]:px-1 text-[13px] font-semibold tabular-nums transition duration-150 active:scale-95 motion-reduce:transition-none ${
              on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line text-sub hover:border-brand-500 hover:text-brand-700'
            }`}
            onClick={() => {
              const el = formRef.current?.elements.namedItem('gps_radius_m')
              if (!(el instanceof HTMLInputElement)) return
              el.value = String(r)
              el.dispatchEvent(new Event('input', { bubbles: true }))
              setPicked(r)
              onPick(el)
            }}
          >
            {on && picked === r && (
              <>
                <span className="inline-block animate-pop [animation-duration:200ms] motion-reduce:animate-none" data-radius-check>
                  ✓
                </span>{' '}
              </>
            )}
            {m(r)}
          </button>
        )
      })}
      {/* ✏️ 정기 개선 2026-12-31 06:35: 칸 나눔이라 col-span-full 더함 (예전: basis-full만) */}
      <span className={`col-span-full basis-full text-xs ${okN ? 'text-sub' : 'font-semibold text-amber-700'}`} data-radius-walk>
        {okN ? `${m(n)} · 행사장에서 걸어서 약 ${walkMin(n)}분 거리` : '허용 반경은 50~5000m로 넣어 주세요'}
      </span>
    </div>
  )
}

// ✏️ 정기 개선 2026-12-15 22:35 — 새 부품: 좌표 확인 한 줄 (노란 줄이 먼저: 순서 바뀜 > 한국 밖 > 숫자 아님 > 좌표 없는 링크 · 그다음 붙여넣기 결과 초록 줄)
function CoordLine({ note, check, onSwap }: { note: 'link' | 'dms' | 'swap' | 'swapped' | 'nolink' | null; check: ReturnType<typeof checkCoords>; onSwap: () => void }) {
  const warn =
    check === 'swap'
      ? '위도·경도 순서가 바뀐 것 같아요'
      : check === 'out'
        ? '한국 밖 위치예요 · 좌표를 확인해 주세요'
        : check === 'bad'
          ? '위도·경도는 35.1890처럼 숫자로 넣어 주세요'
          : note === 'nolink'
            ? '이 링크에는 좌표가 없어요 · 지도에서 행사장을 길게 눌러 좌표를 복사해 주세요'
            : null
  const done =
    !warn && check === 'ok' && note && note !== 'nolink'
      ? { link: '✓ 지도 링크에서 좌표를 찾아 넣었어요', dms: '✓ 도·분·초 좌표를 숫자로 바꿔 넣었어요', swapped: '✓ 위도·경도 순서를 바로잡아 넣었어요', swap: '✓ 위도·경도 순서를 바꿨어요' }[note]
      : null
  const text = warn ?? done
  if (!text) return null
  return (
    <p
      key={text}
      role="status"
      data-coord-line={warn ? (check === 'swap' || check === 'out' || check === 'bad' ? check : 'nolink') : note!}
      className={`flex animate-pop items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold [animation-duration:200ms] motion-reduce:animate-none ${
        warn ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'
      }`}
    >
      <span className="min-w-0 flex-1">{text}</span>
      {check === 'swap' && (
        <button type="button" className="btn btn-sm shrink-0 bg-white text-amber-800 transition active:scale-95" onClick={onSwap} data-coord-swap>
          순서 바꾸기
        </button>
      )}
    </p>
  )
}

/** '최근 값' 칩: 이 회사가 지난 공고에 쓴 값을 눌러서 넣음 (고른 칩은 ✓ · 값이 없으면 줄 자체가 없음) */
// ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): '최근 급여' 칩 글자 — '시급 11,000원' / '일급 130,000원 · 교통비 1만원'
//   수당은 칩이 짧게 '1만원'·'1.5만원'·'7천원' (딱 떨어지지 않으면 '12,345원' 그대로) · 수당 이름은 6자까지 (채울 때는 전체 이름)
function shortWon(n: number) {
  if (n >= 10000 && n % 1000 === 0) return `${n / 10000}만원`
  if (n < 10000 && n % 1000 === 0) return `${n / 1000}천원`
  return won(n)
}
function payChipText(p: RecentPay) {
  const lb = (p.label || '수당').slice(0, 6)
  return `${p.type === 'daily' ? '일급' : '시급'} ${won(p.wage)}${p.allowance ? ` · ${lb} ${shortWon(p.allowance)}` : ''}`
}

// ✏️ 정기 개선 2026-12-30 14:35: scroll 옵션 더함 (켜면 한 줄로 옆으로 밀기 + 끝 흐림 .fade-x — 칩 글자가 길어 360px에서 두 줄로 흔들리지 않게 · '최근 시간' 칩만 씀, 나머지는 예전 그대로 줄바꿈)
//   예전: scroll 없음 (항상 flex-wrap)
function RecentChips({ name, label, items, onPick, className = '', scroll = false }: { name: string; label: string; items: { key: string; text: string }[]; onPick: (i: number) => void; className?: string; scroll?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null)
  if (!items.length) return null
  return (
    <div className={`${scroll ? 'fade-x flex flex-nowrap overflow-x-auto pb-0.5 [&>*]:shrink-0' : 'flex flex-wrap'} items-center gap-1.5 ${className}`} data-recent={name}>
      <span className="shrink-0 text-xs font-semibold text-mute">{label}</span>
      {items.map((it, i) => (
        <button
          key={it.key}
          type="button"
          aria-pressed={picked === it.key}
          className={`max-w-[13rem] truncate rounded-full border px-3 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
            picked === it.key ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line text-sub hover:border-brand-500 hover:text-brand-700'
          }`}
          onClick={() => {
            setPicked(it.key)
            onPick(i)
          }}
        >
          {/* ✏️ 정기 개선 2026-12-02 13:36: 고른 칩의 ✓가 0.2초 톡 (움직임 줄이기면 그냥 나타남 · 글자는 예전과 같게 '✓ 값') */}
          {picked === it.key && (
            <>
              <span className="inline-block animate-pop [animation-duration:200ms] motion-reduce:animate-none" data-recent-check>
                ✓
              </span>{' '}
            </>
          )}
          {it.text}
        </button>
      ))}
    </div>
  )
}

function preview(form: HTMLFormElement | null) {
  if (!form) return null
  const f = new FormData(form)
  const g = (k: string) => String(f.get(k) ?? '')
  const n = (k: string) => Number(g(k).replace(/,/g, '')) || 0
  if (!g('start_time') || !g('end_time')) return null
  const rule: PayRule & Pick<Job, 'start_date' | 'start_time' | 'end_time'> = {
    pay_type: g('pay_type') === 'daily' ? 'daily' : 'hourly',
    hourly_wage: n('hourly_wage'),
    daily_wage: n('daily_wage'),
    break_mode: (g('break_mode') as Job['break_mode']) || 'auto',
    break_minutes: n('break_minutes'),
    round_unit: n('round_unit') || 30,
    early_clamp: f.get('early_clamp') === 'on',
    premium_enabled: f.get('premium_enabled') === 'on',
    allowance: n('allowance'),
    tax_type: 'none',
    employment_insurance: false,
    start_date: g('start_date') || '2026-01-01',
    start_time: g('start_time'),
    end_time: g('end_time'),
  }
  return estimateDay(rule)
}

export default function JobForm({
  job,
  templates,
  otherTpls = [],
  defaults,
  approved = 0,
  applied = 0, // ✏️ 정기 개선 2026-12-10 15:35: 지금 지원(대기) 인원 — 바뀐 내용 알림 받을 사람 수
  recent,
  company,
  fallbackContact = null,
  openSchedule = false,
  sameDay = [], // ✏️ 정기 개선 2026-12-18 21:35: 새로 추가
  meetingRecent = [], // ✏️ 정기 개선 2026-12-26 08:35: 새로 추가
  me, // ✏️ 정기 개선 2027-01-01 15:35: 새로 추가 — 현장 담당자 두 칸이 비었을 때 '나로 채우기'
}: {
  job: Job | null
  templates: Tpl[]
  /** 내 다른 회사의 계약서 서식 (이 회사에 계약서 서식이 없을 때 바로 가져오기 · 정기 개선 2026-11-25 12:35) */
  otherTpls?: OtherTpl[]
  // ✏️ 정기 개선 2027-01-02 03:35: raisedFrom 더함 — 새 공고에서 회사 기본 시급이 오늘 최저보다 낮아 최저로 올려 넣었을 때 원래 값 (예전: { hourly_wage: number; premium: boolean })
  defaults: { hourly_wage: number; premium: boolean; raisedFrom?: number }
  /** 새 공고: 이 회사의 지난 공고에서 가져올 수 있는 값 (장소·지급일 안내·현장 담당자) */
  recent?: RecentJobValues
  /** 공고 수정: 지금 확정된 인원 (모집 인원을 그보다 줄이면 안내) */
  approved?: number
  /** ✏️ 정기 개선 2026-12-10 15:35: 공고 수정 — 지금 지원(대기) 인원 (확정 + 지원 = 바뀐 내용 알림을 받는 사람) */
  applied?: number
  /** 새 공고 · 여러 회사를 맡은 관리자: 올라갈 회사 이름 (등록 버튼에 함께 · 다른 회사로 잘못 올리지 않게) */
  company?: string
  /** 현장 담당 번호를 비우면 근무자에게 대신 보이는 회사 문의 번호 ('김담당 010-…' · 없으면 null) */
  fallbackContact?: string | null
  /** 복사해서 막 만든 공고: '일정 · 인원' 칸을 펼치고 테두리를 한 번 반짝 (날짜부터 바꾸게 · 기본 정보는 한 줄 요약으로 접음) */
  openSchedule?: boolean
  /** ✏️ 정기 개선 2026-12-18 21:35: 오늘부터 120일 안의 이 회사 공고 + 내 다른 회사 행사 (고른 날짜와 겹치면 '같은 날 다른 행사' · 새로 추가) */
  sameDay?: DayJob[]
  /** ✏️ 정기 개선 2026-12-26 08:35 (새로 추가): 공고 수정 · 집결 장소가 비어 있을 때 이 회사 지난 공고에 쓴 집결 장소 (최근 2개 · 눌러서 넣음) */
  meetingRecent?: string[]
  /** ✏️ 정기 개선 2027-01-01 15:35 (새로 추가): 지금 관리자 본인 이름·번호 (이 회사 관리자로 들어온 경우만 · 운영자가 둘러볼 때·번호 없으면 없음) — 현장 담당자 두 칸이 다 비면 한 번에 채우는 칩 */
  me?: { name: string; phone: string }
}) {
  const [state, action] = useActionState(saveJob.bind(null, job?.id ?? null), null)
  // 현장 담당 번호를 썼는지 (비우면 근무자에게 무엇이 보이는지 바로 아래에 알려 줌 · 최근 담당 칩으로 채워도 같게)
  const [mgrPhone, setMgrPhone] = useState(() => !!job?.manager_phone)
  // ✏️ 정기 개선 2027-01-01 15:35: '나로 채우기'를 눌렀는지 (눌렀으면 칩 대신 '✓ 내 이름·번호를 넣었어요' 한 줄 · 새로 추가)
  const [meDone, setMeDone] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const [est, setEst] = useState(() => (job ? estimateDay(job) : null))
  // ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 칩·맞추기 버튼으로 칸을 채워 '하루 약' 금액이 바뀌면 얼마나 바뀌었는지 (▲/▼ n원 · 2.6초 뒤 사라짐 · 손으로 고치면 바로 사라짐)
  const [estDiff, setEstDiff] = useState<{ v: number; k: number } | null>(null)
  useEffect(() => {
    if (!estDiff) return
    const t = setTimeout(() => setEstDiff(null), 2600)
    return () => clearTimeout(t)
  }, [estDiff])
  // ✏️ 정기 개선 2026-11-27 13:36: 새 공고도 처음부터 '공고 시간대로 일하면 하루 …원' (기본 시간·시급으로 · 예전엔 한 칸을 고쳐야 나타났음 · 계산은 그대로)
  useEffect(() => {
    if (!job) setEst(preview(formRef.current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [payType, setPayType] = useState(job?.pay_type ?? 'hourly')
  // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '끝나는 시간을 몰라요' 체크 (켜면 종료 칸은 '예정 종료' · 실제는 출퇴근 기록대로 · 1분 단위) — 새로 추가
  const [endOpen, setEndOpen] = useState(() => isEndOpen(job))
  const [breakMode, setBreakMode] = useState(job?.break_mode ?? 'auto')
  // 근무시간 절사: 고르는 대로 예시가 바뀜 (8시간 25분 일하면 몇 시간으로 인정되는지)
  const [roundUnit, setRoundUnit] = useState(job?.round_unit ?? 30)
  // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): 켜면 '기록 그대로 인정' 안내 (예전: 늘 아래 예시)
  const roundHint = endOpen ? (
    <span data-round-open>
      끝나는 시간 모르는 공고는
      <br />→ <b className="font-semibold text-sub">1분 단위 그대로 인정</b>
    </span>
  ) : (
    <span data-round-example>
      8시간 25분 일하면
      <br />→ <b className="font-semibold text-sub">{roundUnit <= 1 ? '그대로' : minutesText(Math.floor(505 / roundUnit) * roundUnit)} 인정</b>
    </span>
  )
  const [taxType, setTaxType] = useState(job?.tax_type ?? 'daily')
  // 실수 막기: 모집 인원을 이미 확정한 인원보다 적게 고치면 바로 안내 (확정은 그대로라 인원이 넘침)
  const [headcount, setHeadcount] = useState(job?.headcount ?? 10)
  // 인원 미정: 공고에는 '인원 미정' · 숫자는 최대 인원으로만 (10명 계획이지만 덜 뽑을 수도 있을 때)
  const [tbd, setTbd] = useState(() => (job ? headcountTbd(job) : false))
  // 근무자에게 남은 자리·확정 인원 보이기 (기본 꺼짐 · 켠 공고만 카드에 'n자리 남음'과 칸 막대)
  const [showCount, setShowCount] = useState(() => (job ? shows(job, 'headcount') : false))
  // 모집 대상: 아르바이트 / 전문가 (전문가 의뢰는 사업소득 3.3% · 용역계약서, 화면 색도 보라로)
  const [audience, setAudience] = useState<'worker' | 'expert'>(job?.audience ?? 'worker')
  // 서류 서식: 처음 쓰는 회사는 서식이 없음 → 이 화면에서 바로 기본 서식 불러오기 (쓰던 내용 그대로 · 새로 생긴 서식은 차례로 올라옴) — 정기 개선 2026-11-25 10:35
  const [tpls, setTpls] = useState(templates)
  const [freshTpl, setFreshTpl] = useState<string[]>([])
  const [tplState, setTplState] = useState<'idle' | 'busy' | 'fail'>('idle')
  const [tplAdded, setTplAdded] = useState<number | null>(null)
  // 내 다른 회사 계약서 가져오기: 가져온 회사 이름 · 글에 그 회사 이름이 그대로 있는지 (고치라고 알려 줌)
  const [tplCopied, setTplCopied] = useState<{ from: string; title: string; named: boolean } | null>(null)
  const [copying, setCopying] = useState<string | null>(null)
  const copyTpl = async (id: string) => {
    setCopying(id)
    try {
      const r = await copyTemplateHere(id)
      if (r.added) {
        const t = r.added
        setTpls((now) => (now.some((x) => x.id === t.id) ? now : [...now, t]))
        setFreshTpl([t.id])
        setTplCopied({ from: r.from ?? '', title: t.title, named: !!r.named })
        setTplState('idle')
      } else setTplState('fail')
    } catch {
      setTplState('fail')
    }
    setCopying(null)
  }
  const restoreTpls = async () => {
    setTplState('busy')
    try {
      const { added } = await restoreDefaultTemplatesHere()
      setTpls((now) => [...now, ...added.filter((t) => !now.some((x) => x.id === t.id))])
      setFreshTpl(added.map((t) => t.id))
      setTplAdded(added.length)
      setTplState('idle')
    } catch {
      setTplState('fail')
    }
  }
  const [locMsg, setLocMsg] = useState('')
  // '현재 위치로': 찾는 동안 버튼이 '찾는 중…' (길면 10초) · 좌표가 들어오면 두 칸이 잠깐 초록 테두리
  const [locating, setLocating] = useState(false)
  const [mapSrc, setMapSrc] = useState<string | null>(null)
  const latRef = useRef<HTMLInputElement>(null)
  const lngRef = useRef<HTMLInputElement>(null)
  // 접힌 칸 제목 옆 요약을 지금 입력값으로 (처음 그릴 때는 자리만 잡아 둠)
  const [fd, setFd] = useState<FormData | null>(null)
  const isNew = !job

  useEffect(() => {
    setFd(new FormData(formRef.current!))
    // 공고 화면의 '근로계약서 지정하기'처럼 #칸이름으로 들어오면 그 칸을 펼침
    const openHash = () => {
      const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))
      if (el instanceof HTMLDetailsElement) {
        el.open = true
        el.scrollIntoView()
      }
      // ✏️ 정기 개선 2026-12-02 10:36: 접힌 묶음 안의 칸(예: #meeting_point)으로 오면 그 묶음을 펼침 — 앱 안에서 넘어오면 브라우저가 대신 펼쳐 주지 않음 (가운데로·테두리는 HashFocus)
      else if (el) {
        const box = el.closest('details')
        if (box) box.open = true
      }
    }
    openHash()
    window.addEventListener('hashchange', openHash)
    return () => window.removeEventListener('hashchange', openHash)
  }, [])

  const v = (k: string) => String(fd?.get(k) ?? '').trim()
  // ✏️ 정기 개선 2027-01-01 15:35 (새로 추가): 현장 담당자 이름·번호가 둘 다 비었는지 ('나로 채우기' 칩 · 다시 다 지우면 칩이 다시 나옴)
  const mgrEmpty = !!fd && !v('manager_name') && !v('manager_phone').replace(/\D/g, '')
  const brief = (text: string) => (fd ? text : '\u00a0')
  // ✏️ 정기 개선 2026-12-10 15:35: 공고 수정 — 저장된 공고와 지금 입력값이 다른 항목 (서버가 알림으로 보내는 7가지만) · 보내는지(서버 조건 그대로) · 시간이 바뀌면 확정자에게 동의를 묻는지
  const changes = job && job.status !== 'cancelled' ? changesOf(job, fd) : []
  const sendSt = job ? sendState(job, fd, approved + applied) : 'none'
  // 날짜·시각 바로 확인 (요일을 보여 주고, 지난 날짜·거꾸로 된 종료일·밤샘을 쓰는 대로 알려 줌)
  const sd = fd ? v('start_date') : (job?.start_date ?? '')
  const ed = fd ? v('end_date') : job && job.end_date !== job.start_date ? job.end_date : ''
  const st = fd ? v('start_time') : (job?.start_time.slice(0, 5) ?? '09:00')
  const et = fd ? v('end_time') : (job?.end_time.slice(0, 5) ?? '18:00')
  // ✏️ 정기 개선 2027-01-01 11:35 — 새로 추가: 복사해서 막 만든 임시 공고(?open=schedule · 아직 '임시 저장') — 날짜 빠른 고르기 칩을 새 공고처럼 보여 주고, 옛 날짜 그대로면 '지난 날짜'로 알림
  const copyDraft = openSchedule && job?.status === 'draft'
  // ✏️ 정기 개선 2027-01-01 11:35: copyDraft면 복사해 온 옛 날짜도 '지난 날짜'로 알림 (저장은 그대로 · 예전: (isNew || sd !== job?.start_date))
  const pastStart = !!fd && !!sd && sd < kstDate() && (isNew || copyDraft || sd !== job?.start_date)
  const endBefore = !!sd && !!ed && ed < sd
  const spanDays = sd && ed && !endBefore ? Math.round((Date.parse(ed) - Date.parse(sd)) / 86_400_000) + 1 : 1
  // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): '날짜마다 시간 다르게' 숨은 칸 값 (기본 시간과 다른 날만) → '같은 날 다른 행사'가 그날 시간으로 견줌 · 못 읽으면 없음
  const myDayTimes = ((): Record<string, { start: string; end: string }> | null => {
    if (!fd) return job?.day_times ?? null
    if (spanDays < 2) return null
    try {
      const o = JSON.parse(v('day_times') || 'null')
      return o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, { start: string; end: string }>) : null
    } catch {
      return null
    }
  })()
  const overnight = !!st && !!et && et <= st
  // ✏️ 정기 개선 2026-12-15 18:35: 주휴 안내 한 줄 (근로소득 알바 공고만 · 새로 더함)
  const weekly = audience === 'worker' && taxType === 'daily' && !endBefore ? weeklyHint(sd, ed || sd, spanDays, est?.paidMin ?? 0) : null
  // 최저임금 확인 (쓰는 대로 · 저장할 때 서버가 막는 것과 같은 기준)
  const hourlyNow = Number(fd ? v('hourly_wage') : (job?.hourly_wage ?? defaults.hourly_wage))
  const dailyNow = Number(fd ? v('daily_wage') : job?.daily_wage || 100_000)
  const hourlyLow = payType === 'hourly' && hourlyNow > 0 && hourlyNow < MIN_WAGE_2026
  const minDaily = est && est.paidMin > 0 ? Math.ceil((est.paidMin / 60) * MIN_WAGE_2026) : 0
  const dailyLow = payType === 'daily' && minDaily > 0 && dailyNow > 0 && dailyNow < minDaily
  // ✏️ 정기 개선 2026-12-30 06:35 — 새로 추가: 근무일이 2027-01-01 이후로 걸치면 2027년 최저임금(10,700원)으로도 봄 (알려 주기만 · 저장 막는 기준·서버는 2026년 그대로)
  //   ✏️ 사용자 요청 2026-12-30: 이제 서버도 같은 기준(low2027)으로 저장을 막아요 — 위 '알려 주기만 · 서버는 2026년 그대로'는 예전 설명
  //   시급: 시급 < 10,700 · 일급: 일급 < 근무시간 × 10,700 (위 minDaily와 같은 셈법) · 2026년 최저보다도 낮으면 위 빨간 안내가 먼저라 이 줄은 안 보임
  const in2027 = reaches2027(ed || sd)
  const minDaily27 = est && est.paidMin > 0 ? Math.ceil((est.paidMin / 60) * MIN_WAGE_2027) : 0
  const low27 = !in2027
    ? null
    : payType === 'hourly' && !hourlyLow && hourlyNow > 0 && hourlyNow < MIN_WAGE_2027
      ? { name: 'hourly_wage', to: MIN_WAGE_2027, label: `시급 ${MIN_WAGE_2027.toLocaleString()}원` }
      : payType === 'daily' && !dailyLow && minDaily27 > 0 && dailyNow > 0 && dailyNow < minDaily27
        ? { name: 'daily_wage', to: Math.ceil(minDaily27 / 1000) * 1000, label: `일급 ${(Math.ceil(minDaily27 / 1000) * 1000).toLocaleString()}원` }
        : null
  // ✏️ 정기 개선 2027-01-02 03:35 — 새로 추가: 칸 아래 안내 글만 올해 기준으로 (날짜를 아직 안 고른 새 공고도 오늘이 2027년이면 2027년 기준 · in2027·low27·빨간 표시 기준은 그대로)
  const hint27 = in2027 || (!sd && !ed && kstDate() >= WAGE_2027_FROM)
  const contractMethod = (fd ? v('contract_method') : job?.contract_method) || 'app'
  const CONTRACT_TEXT: Record<string, string> = { app: '', paper: '종이', external: '다른 서비스' }
  const docTitles = tpls
    .filter((t) => fd?.getAll('required_docs').includes(t.id) && (contractMethod === 'app' || t.kind !== 'contract'))
    .map((t) => t.title)
  const STATUS_TEXT: Record<string, string> = { open: '모집중', closed: '모집마감', draft: '임시저장', done: '종료', cancelled: '행사 취소' }

  // 좌표를 코드로 채운 뒤: 요약·안내를 지금 값으로 맞추고, 두 칸이 채워졌다는 걸 잠깐 보여 줌 ('움직임 줄이기'면 표시만)
  // 코드로 채운 칸: 채워졌다는 걸 잠깐 보여 줌 (초록 테두리 0.7초 · '움직임 줄이기'면 표시만)
  const flash = (el: HTMLElement | null) => {
    if (!el) return
    el.dataset.filled = String(Date.now())
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate?.([{ boxShadow: '0 0 0 3px rgb(16 185 129 / 0.5)' }, { boxShadow: '0 0 0 3px rgb(16 185 129 / 0)' }], { duration: 700, easing: 'ease-out' })
    }
  }
  const coordsFilled = () => {
    setEst(preview(formRef.current))
    setFd(new FormData(formRef.current!))
    flash(latRef.current)
    flash(lngRef.current)
  }
  // '최근 값' 칩: 여러 칸을 한 번에 채움 (요약·안내도 지금 값으로 · 고친 것으로 쳐서 나갈 때 한 번 멈춤)
  const put = (pairs: Record<string, string>) => {
    const f = formRef.current!
    for (const [n, val] of Object.entries(pairs)) {
      const el = f.elements.namedItem(n)
      if (!(el instanceof HTMLInputElement)) continue
      el.value = val
      el.dispatchEvent(new Event('input', { bubbles: true }))
      flash(el)
    }
    // ✏️ 정기 개선 2027-01-01 16:35: 바뀌기 전 '하루 약'과 견줘 ▲/▼ 표시 (예전: setEst(preview(f)) 한 줄)
    const before = est?.gross
    const next = preview(f)
    setEst(next)
    if (before != null && next && next.gross !== before) setEstDiff({ v: next.gross - before, k: Date.now() })
    setFd(new FormData(f))
  }
  // ✏️ 정기 개선 2026-12-15 22:35: 붙여 넣은 글에서 좌표 찾기를 넓힘 (lib/coords) — 지도 링크(구글·카카오·lat=…&lng=…)·도분초·순서가 바뀐 좌표도 두 칸에
  //   · 좌표가 없는 짧은 링크면 그대로 붙이지 않고 '이 링크에는 좌표가 없어요' · 어떻게 채웠는지 한 줄(coordNote)
  //   예전: '숫자, 숫자' 모양만 그대로 두 칸에 (링크·도분초는 위도 칸에 글자 그대로 붙음, 순서가 바뀌어도 그대로)
  const [coordNote, setCoordNote] = useState<'link' | 'dms' | 'swap' | 'swapped' | 'nolink' | null>(null)
  const pasteCoords = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const r = parseCoords(e.clipboardData.getData('text'))
    if (r.ok) {
      e.preventDefault()
      latRef.current!.value = r.lat
      lngRef.current!.value = r.lng
      setCoordNote(r.swapped ? 'swapped' : r.from === 'link' ? 'link' : r.from === 'dms' ? 'dms' : null)
      coordsFilled()
    } else if (r.reason === 'link') {
      e.preventDefault()
      setCoordNote('nolink')
    }
  }
  // 위도·경도가 서로 바뀌어 들어간 것 같을 때 '순서 바꾸기' (두 칸 값을 맞바꿈)
  const swapCoords = () => {
    const la = latRef.current!.value
    latRef.current!.value = lngRef.current!.value
    lngRef.current!.value = la
    setCoordNote('swap')
    coordsFilled()
  }
  const fillHere = () => {
    if (!navigator.geolocation) {
      setLocMsg('이 기기에서는 위치를 쓸 수 없어요. 좌표를 직접 넣어 주세요.')
      return
    }
    setLocating(true)
    setLocMsg('위치 확인 중…')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        latRef.current!.value = p.coords.latitude.toFixed(6)
        lngRef.current!.value = p.coords.longitude.toFixed(6)
        setLocating(false)
        setLocMsg('현재 위치를 넣었습니다.')
        setCoordNote(null) // ✏️ 2026-12-15 22:35: 붙여넣기 안내 줄은 지움
        coordsFilled()
      },
      () => {
        setLocating(false)
        setLocMsg('위치를 가져오지 못했습니다. 권한을 확인해 주세요.')
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }
  // 실수 막기: '현장에서만 근무 시작'을 켰는데 행사장 좌표가 없으면 저장할 때 막힘 → 켜는 순간 알려 줌
  const gpsOn = fd ? !!fd.get('gps_required') : !!job?.gps_required
  const hasPoint = fd ? !!(v('lat') && v('lng')) : job?.lat != null && job?.lng != null
  const gpsNoPoint = gpsOn && !hasPoint

  return (
    <form
      id="job-form"
      ref={formRef}
      action={action}
      onReset={keepInputs}
      onChange={() => {
        setEst(preview(formRef.current))
        setFd(new FormData(formRef.current!))
        setEstDiff(null) // ✏️ 정기 개선 2027-01-01 16:35: 손으로 고치면 ▲/▼ 표시는 바로 지움 (새로 추가)
      }}
      // 접힌 칸에 빠진 필수 입력이 있으면 그 칸을 펼쳐서 바로 보이게
      onInvalidCapture={(e) => (e.target as HTMLElement).closest('details')?.setAttribute('open', '')}
      // ✏️ 정기 개선 2026-12-31 07:35: 접힌 칸 요약이 휴대폰(360px)에서 '…'로 잘리지 않게 두 줄까지 (낱말 단위로 줄바꿈 · 글자는 그대로 · 펼친 칸은 예전처럼 숨김 · 띄어쓰기 없는 긴 낱말은 칸 안에서 끊음)
      //   예전: className="space-y-3" (요약은 한 줄, 넘치면 '…')
      className="space-y-3 [&_details:not([open])>summary_[data-fold-summary]]:line-clamp-2 [&_details:not([open])>summary_[data-fold-summary]]:whitespace-normal [&_details:not([open])>summary_[data-fold-summary]]:break-keep [&_details:not([open])>summary_[data-fold-summary]]:wrap-anywhere"
      data-mode={audience === 'expert' ? 'pro' : undefined}
    >
      {/* 고친 채로 다른 화면을 누르면 한 번 멈춤 (저장 버튼은 아래에 늘 보여서 바는 없이) */}
      <UnsavedBar formId="job-form" state={state} bar={false} />
      <fieldset className="grid grid-cols-2 gap-2" aria-label="모집 대상">
        {(
          [
            ['worker', '🙋 아르바이트 모집', '근로계약 · 일용근로소득'],
            ['expert', '🎛️ 전문가 의뢰', '용역계약 · 사업소득 3.3%'],
          ] as const
        ).map(([k, t, d]) => (
          <label
            key={k}
            className={`cursor-pointer rounded-2xl border-2 px-4 py-3 transition ${audience === k ? 'border-brand-500 bg-brand-50' : 'border-line bg-white'}`}
          >
            <input
              type="radio"
              name="audience"
              value={k}
              checked={audience === k}
              onChange={() => {
                setAudience(k)
                setTaxType(k === 'expert' ? 'business' : 'daily')
              }}
              className="sr-only"
            />
            <span className="block font-bold whitespace-nowrap">{t}</span>
            <span className="block text-xs text-sub">{d}</span>
          </label>
        ))}
      </fieldset>
      <Fold title="기본 정보" open={!openSchedule} summary={brief(v('title') || '제목을 적어 주세요')}>
        <Field label="공고 제목 *">
          <input name="title" className="input" defaultValue={job?.title} placeholder="예) 진주남강유등축제 안내·질서 스태프" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="행사명">
            <input name="event_name" className="input" defaultValue={job?.event_name ?? ''} placeholder="2026 진주남강유등축제" />
          </Field>
          <Field label="업무내용" hint="근로계약서 '업무내용'에 들어갑니다.">
            <input name="task" className="input" defaultValue={job?.task ?? ''} placeholder="관람객 안내, 동선 통제, 부스 운영 보조" />
          </Field>
        </div>
        {/* ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): '역할' — 한 행사를 설치·운영처럼 따로 뽑을 때 (행사명이 같고 역할이 적힌 공고끼리 한 행사로 묶임) */}
        <Field label="역할 (선택)" hint="설치·운영처럼 역할마다 시간·시급이 다르면 역할별로 공고를 따로 만들어요. 행사명이 같으면 한 행사로 묶여요.">
          <input name="role" className="input" defaultValue={splitRole(job?.conditions).role ?? ''} placeholder="예) 설치" maxLength={ROLE_MAX} list="role-suggest" data-role-input />
          <datalist id="role-suggest">
            {ROLE_SUGGEST.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </Field>
        {/* ✏️ 사용자 요청 2026-12-22 (새로 추가): '일 특징' 칩 — 업무내용 바로 아래 (지원자가 어떤 일인지 한눈에) */}
        {/* ✏️ 정기 개선 2026-12-25 20:35: 새 공고에서만 '최근' 특징 묶음 (이 회사 지난 공고 · 수정 화면은 그대로) · 예전: <TraitPicker initial={…} /> */}
        <TraitPicker initial={splitTraits(job?.conditions).traits} recent={job ? [] : (recent?.traitSets ?? [])} />
        <Field label="상세 설명">
          <textarea name="description" rows={4} className="input" defaultValue={job?.description ?? ''} placeholder="근무자에게 알릴 내용 (식사 제공, 우천 시 안내 등)" />
        </Field>
      </Fold>

      <Fold
        title="일정 · 인원"
        id="schedule"
        open={isNew || openSchedule}
        flash={openSchedule}
        summary={brief(
          v('start_date')
            ? `${fmtDate(v('start_date'))}${v('end_date') && v('end_date') !== v('start_date') ? ` ~ ${fmtDate(v('end_date'))}` : ''} ${v('start_time')}~${v('end_time')} · ${tbd ? '인원 미정' : `${v('headcount')}명`}`
            : '날짜를 정해 주세요',
        )}
      >
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <Field label="시작일 *" hint={sd ? (pastStart ? `지난 날짜 · ${fmtDate(sd)}` : fmtDate(sd)) : undefined} warn={pastStart}>
            <input type="date" name="start_date" className="input" defaultValue={job?.start_date} required data-missing={pastStart ? '' : undefined} />
          </Field>
          <Field label="종료일" hint={endBefore ? '시작일보다 빨라요' : ed ? `${fmtDate(ed)} · ${spanDays}일` : '하루짜리면 비워 두세요'} warn={endBefore}>
            <input type="date" name="end_date" className="input" defaultValue={job && job.end_date !== job.start_date ? job.end_date : ''} data-missing={endBefore ? '' : undefined} />
          </Field>
          {/* ✏️ 정기 개선 2026-12-13 07:35: 새 공고만 — 날짜 칸 바로 아래 한 줄 전체에 '오늘·내일·토·일' + '하루·2일·3일' 칩 (넓은 화면은 맨 아래 줄) · 공고 수정에는 없음 (확정자가 있을 수 있어서) (새로 추가) */}
          {/* ✏️ 정기 개선 2027-01-01 11:35: 복사해서 막 만든 임시 공고(copyDraft)에도 보임 — 옛 날짜를 칩 한 번으로 바꾸게 (확정자 없는 임시 공고만 · 예전: {isNew && (…)}) */}
          {(isNew || copyDraft) && (
            <div className="col-span-2 sm:order-last sm:col-span-5" data-date-quick-copy={copyDraft || undefined}>
              {/* ✏️ 정기 개선 2026-12-18 21:35: busy 추가 — 이미 행사가 있는 날 칸에 작은 점 (예전: sd·ed·onPick만) */}
              <DateQuick sd={sd} ed={ed} onPick={put} busy={sameDay} />
            </div>
          )}
          {/* ✏️ 정기 개선 2026-12-31 12:35 — 새로 추가: 고른 날짜 안에 공휴일이 있으면 '🎌 1/1(금) 신정 포함' 한 줄 (한 줄 전체 · 넓은 화면은 맨 아래 줄 · 없으면 칸도 없음)
              새 공고·공고 수정 모두 · 회사 설정이 5인 이상이면 '휴일 가산 50%는 근무 뒤 직접 넣어요' · 알려 주기만 (저장·급여 계산 그대로) */}
          {!endBefore && (
            <div className="col-span-2 -mt-1.5 empty:hidden sm:order-last sm:col-span-5">
              <HolidayInRange sd={sd} ed={ed} fivePlus={!!defaults.premium} />
            </div>
          )}
          <Field label="시작 시각 *">
            <input type="time" name="start_time" className="input" defaultValue={job?.start_time.slice(0, 5) ?? '09:00'} required />
          </Field>
          {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): 체크하면 이름이 '예정 종료' · 안내 '대략이라도 적어요' (예전: 늘 '종료 시각 *'과 아래 안내) */}
          <Field
            label={endOpen ? '예정 종료 *' : '종료 시각 *'}
            // ✏️ 정기 개선 2026-12-30 14:35: '휴게 빼고 n시간'의 시간 글자를 PopOnChange로 감쌈 (시각을 고치면 0.2초 톡 · 글자는 그대로) · 예전: `휴게 빼고 ${hoursOf(est.paidMin)}`
            hint={endOpen ? (overnight ? `다음날 ${et}쯤 · 대략이라도 적어요` : '대략이라도 적어요 · 계약서에 들어가요') : overnight ? `다음날 ${et} 끝 (밤샘)` : est && est.paidMin > 0 ? <>휴게 빼고 <PopOnChange value={hoursOf(est.paidMin)}>{hoursOf(est.paidMin)}</PopOnChange></> : '시작보다 이르면 다음날'}
          >
            <input type="time" name="end_time" className="input" defaultValue={job?.end_time.slice(0, 5) ?? '18:00'} required />
          </Field>
          {/* ✏️ 정기 개선 2026-12-30 14:35 — 새로 추가: 새 공고만 시각 칸 바로 아래 '최근 시간' 칩 (이 회사 지난 공고의 시작~종료 · 겹치지 않게 3개)
              이 회사에 지난 공고가 없으면 내 다른 회사 공고 시각 2개 ('내 다른 회사') · 누르면 두 칸에 넣고 초록 테두리(기존 put·flash) + '끝나는 시간을 몰라요'도 그 공고대로
              칩 ✓ 0.2초 톡 (기존 RecentChips) · 넓은 화면은 맨 아래 줄 · 공고 수정에는 없음 (확정자가 있을 수 있어서) */}
          {isNew && !!recent?.times?.length && (
            <div className="col-span-2 -mt-1.5 sm:order-last sm:col-span-5" data-recent-times-row>
              <RecentChips
                name="times"
                scroll
                label={recent.timesOther ? '내 다른 회사' : '최근'}
                items={recent.times.map((t) => ({ key: `${t.start}~${t.end}|${t.open ? 1 : 0}`, text: timeChipText(t) }))}
                onPick={(i) => {
                  const t = recent.times![i]
                  put({ start_time: t.start, end_time: t.end })
                  setEndOpen(t.open)
                }}
              />
            </div>
          )}
          {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '끝나는 시간을 몰라요 · 행사 끝날 때까지' 체크 (한 줄 전체 · 넓은 화면은 맨 아래 줄) — 새로 추가
              켜면: 실제 끝난 시각까지 출퇴근 기록대로 계산 · 1분 단위 · 시급제만 (일급제면 노란 줄 + '시급제로 바꾸기') · 0.25초 톡 (움직임 줄이기면 없음) */}
          <div className="col-span-2 sm:order-last sm:col-span-5" data-end-open-row>
            <input type="hidden" name="end_open_form" value="1" />
            <label className="flex items-start gap-2.5">
              <input type="checkbox" name="end_open" checked={endOpen} onChange={(e) => setEndOpen(e.currentTarget.checked)} className="mt-0.5 size-5 shrink-0 accent-brand-600" />
              <span className="min-w-0 text-sm break-keep">
                <span className="font-semibold">끝나는 시간을 몰라요</span> <span className="text-mute">· 행사 끝날 때까지</span>
                {endOpen && (
                  <span className="block animate-pop text-xs text-sub [animation-duration:250ms] motion-reduce:animate-none" data-end-open-note>
                    실제 끝난 시각까지 출퇴근 기록대로 계산해요 · 1분 단위 · 시급제만
                  </span>
                )}
              </span>
            </label>
            {endOpen && payType === 'daily' && (
              <p className="mt-1 ml-[30px] animate-pop text-xs font-semibold break-keep text-amber-700 [animation-duration:250ms] motion-reduce:animate-none" data-end-open-daily data-warn="">
                일급제로는 올릴 수 없어요 ·{' '}
                <button
                  type="button"
                  className="whitespace-nowrap underline underline-offset-2"
                  onClick={() => {
                    setPayType('hourly')
                    requestAnimationFrame(() => {
                      if (!formRef.current) return
                      setEst(preview(formRef.current))
                      setFd(new FormData(formRef.current))
                    })
                  }}
                >
                  시급제로 바꾸기
                </button>
              </p>
            )}
          </div>
          {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 여러 날 공고 — '날짜마다 시간 다르게' (한 줄 전체 · 넓은 화면은 맨 아래 줄 · 하루짜리면 없음) — 새로 추가 */}
          {spanDays >= 2 && (
            <div className="col-span-2 sm:order-last sm:col-span-5">
              <DayTimesField sd={sd} ed={ed} st={st} et={et} initial={job?.day_times} onUpdate={() => formRef.current && setFd(new FormData(formRef.current))} />
            </div>
          )}
          {/* ✏️ 정기 개선 2026-12-18 21:35: 고른 날짜에 이미 있는 이 회사 공고·내 다른 회사 행사 (한 줄 전체 · 넓은 화면은 맨 아래 줄 · 없으면 칸도 없음) — 새로 추가 */}
          {sameDay.length > 0 && (
            <div className="col-span-2 empty:hidden sm:order-last sm:col-span-5">
              {/* ✏️ 정기 개선 2026-12-27 04:35: dt 추가 — 이 공고에 날짜마다 다르게 적은 시간도 견줌 (예전: dt 없이 기본 시간만) */}
              <SameDayJobs jobs={sameDay} sd={sd} ed={ed} st={st} et={et} isNew={isNew} dt={myDayTimes} />
            </div>
          )}
          {/* 휴대폰에서는 한 줄 전체 (인원 미정 안내가 반 칸에서 꺾이지 않게) */}
          <Field label={tbd ? '최대 인원 *' : '모집 인원 *'} className="col-span-2 sm:col-span-1">
            <input
              type="number"
              name="headcount"
              min={1}
              className={`input ${approved > 0 && headcount > 0 && headcount < approved ? 'ring-2 ring-amber-300' : ''}`}
              defaultValue={job?.headcount ?? 10}
              onInput={(e) => setHeadcount(Number(e.currentTarget.value) || 0)}
              aria-describedby={approved > 0 ? 'headcount-hint' : undefined}
              required
            />
            {approved > 0 &&
              (headcount > 0 && headcount < approved ? (
                // 칸이 좁아 두 줄로 나눠 씀 (한 줄로 이으면 말 중간에 꺾임)
                <p id="headcount-hint" className="mt-1 animate-pop text-xs text-amber-700" role="status" data-headcount-warn>
                  <b className="block">확정 {approved}명보다 적어요</b>
                  <span className="block">확정은 그대로예요</span>
                </p>
              ) : (
                <p id="headcount-hint" className="hint" data-headcount-hint>
                  지금 확정 {approved}명
                </p>
              ))}
            {/* 한 줄에 둘: 인원 미정(숫자는 최대 인원으로만) · 근무자에게 인원 보이기(기본 꺼짐) */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4">
              {/* 인원 미정: 근무자에게는 숫자 대신 '인원 미정' (덜 뽑아도 '왜 안 뽑혔나요' 연락이 덜 오게) */}
              <label className="flex min-h-9 items-center gap-2 text-sm font-semibold text-sub" data-headcount-tbd>
                <input type="checkbox" name="headcount_tbd" className="size-4" checked={tbd} onChange={(e) => setTbd(e.currentTarget.checked)} />
                인원 미정
              </label>
              <label className="flex min-h-9 items-center gap-2 text-sm font-semibold text-sub" data-headcount-show>
                <input type="checkbox" name="show_fields" value="headcount" className="size-4" checked={showCount} onChange={(e) => setShowCount(e.currentTarget.checked)} />
                근무자에게 인원 보이기
              </label>
            </div>
            {/* 근무자 공고에 무엇이 보이는지 한 줄 (꺼 두면 아무것도 안 보임) */}
            {showCount && (
              <p className="hint animate-pop" data-headcount-show-hint>
                {tbd ? '공고엔 ‘인원 미정’으로 보여요' : '공고에 ‘남은 자리’가 보여요'}
              </p>
            )}
          </Field>
        </div>
      </Fold>

      <Fold
        title="장소 · 출퇴근 위치 확인"
        open={isNew}
        summary={brief(
          // ✏️ 정기 개선 2026-12-02 15:36: 집결 장소도 요약에 (접혀 있어도 적었는지 바로 · 확정된 사람이 있는데 비었으면 '집결 없음' · 쓰는 대로 바뀜)
          [
            v('location_name') || v('address') || '장소 미입력',
            v('meeting_point') ? `집결 ${v('meeting_point')}` : approved > 0 ? '집결 없음' : '',
            fd?.get('gps_required') ? '현장에서만 근무 시작' : '위치만 기록',
          ]
            .filter(Boolean)
            .join(' · '),
        )}
      >
        {/* 지난 공고의 장소: 누르면 장소명·주소·좌표·반경이 한 번에 (좌표를 다시 찾지 않게) */}
        {recent && (
          <RecentChips
            name="place"
            // ✏️ 정기 개선 2026-12-31 06:35: 이 회사에 지난 장소가 없어 내 다른 회사 공고 장소를 보여 줄 때는 '내 다른 회사' (예전: 항상 '최근 장소')
            label={recent.placesOther ? '내 다른 회사' : '최근 장소'}
            items={recent.places.map((pl) => ({ key: `${pl.name}|${pl.address}`, text: pl.name || pl.address }))}
            onPick={(i) => {
              const pl = recent.places[i]
              put({
                location_name: pl.name,
                address: pl.address,
                lat: pl.lat == null ? '' : String(pl.lat),
                lng: pl.lng == null ? '' : String(pl.lng),
                ...(pl.radius ? { gps_radius_m: String(pl.radius) } : {}),
              })
            }}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="장소명">
            <input name="location_name" className="input" defaultValue={job?.location_name ?? ''} placeholder="진주성 일원" />
          </Field>
          <Field label="주소" className="sm:col-span-2">
            <input name="address" className="input" defaultValue={job?.address ?? ''} placeholder="경남 진주시 남강로 626" />
          </Field>
        </div>
        <Field label="집결 장소 · 시간">
          {/* ✏️ 정기 개선 2026-12-02 10:36: 공고 화면 '집결 장소가 아직 없어요 · 적기 →'(#meeting_point)로 오면 이 칸이 화면 가운데로 · 테두리 0.3초 진하게
              (기존 HashFocus — 앱 안에서 넘어와도 · 움직임 줄이기면 바로) · id만 더함, name·값은 그대로 */}
          <HashFocus prefix="meeting_point" />
          <input
            id="meeting_point"
            name="meeting_point"
            className="input scroll-mt-28 transition-shadow duration-300 data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-300 motion-reduce:transition-none"
            defaultValue={job?.meeting_point ?? ''}
            placeholder="08:40 촉석문 앞 운영본부 천막"
          />
          {/* ✏️ 정기 개선 2026-12-02 13:36: 새 공고 — 이 회사 지난 공고에 쓴 집결 장소 (눌러서 넣고 시간만 고치면 됨 · 없으면 줄 없음) */}
          {recent && <RecentChips name="meeting_point" label="최근" items={(recent.meetings ?? []).map((s) => ({ key: s, text: s }))} onPick={(i) => put({ meeting_point: recent.meetings![i] })} className="mt-1.5" />}
          {/* ✏️ 정기 개선 2026-12-26 08:35 — 새로 추가: 공고 수정에서도 집결 장소가 비어 있으면 같은 '최근' 칩 (관리자 홈 '집결 장소 없음' → 여기로 와서 한 번에 넣게)
              누르면 칸에 들어가고 칸이 반짝 · 고른 칩 ✓ 0.2초 톡 (기존 칩 그대로 · 움직임 줄이기면 그냥 나타남) · 이미 적혀 있으면 줄 없음 · 다른 칸(장소·복장 등) 칩은 그대로 새 공고에서만 */}
          {!recent && job && meetingRecent.length > 0 && (
            <RecentChips name="meeting_point" label="최근" items={meetingRecent.map((s) => ({ key: s, text: s }))} onPick={(i) => put({ meeting_point: meetingRecent[i] })} className="mt-1.5" />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {/* ✏️ 정기 개선 2026-12-15 22:35: 손으로 고치면 붙여넣기 안내 줄(coordNote)은 지움 — onInput만 더함 (예전: onPaste만) */}
          <Field label="위도">
            <input ref={latRef} name="lat" className="input" inputMode="decimal" defaultValue={job?.lat ?? ''} onPaste={pasteCoords} onInput={() => setCoordNote(null)} placeholder="35.1890" />
          </Field>
          <Field label="경도">
            <input ref={lngRef} name="lng" className="input" inputMode="decimal" defaultValue={job?.lng ?? ''} onPaste={pasteCoords} onInput={() => setCoordNote(null)} placeholder="128.0814" />
          </Field>
          <Field label="허용 반경(m)">
            <input type="number" name="gps_radius_m" className="input" defaultValue={job?.gps_radius_m ?? 300} min={50} max={5000} />
          </Field>
          <div className="flex items-end">
            <button type="button" className="btn-soft w-full" disabled={locating} aria-busy={locating} data-loc-here onClick={fillHere}>
              {locating ? '찾는 중…' : '현재 위치로'}
            </button>
          </div>
        </div>
        {/* ✏️ 정기 개선 2026-12-15 22:35: 허용 반경 빠른 고르기 + '걸어서 약 n분' (새로 더함 · 값은 위 '허용 반경' 칸 그대로 · 저장 규칙 그대로) */}
        <RadiusQuick
          value={fd ? v('gps_radius_m') : String(job?.gps_radius_m ?? 300)}
          formRef={formRef}
          onPick={(el) => {
            setFd(new FormData(formRef.current!))
            flash(el)
          }}
        />
        {/* ✏️ 정기 개선 2026-12-15 22:35: 좌표 확인 한 줄 (새로 더함) — 붙여 넣은 링크·도분초에서 찾았는지 / 순서를 바로잡았는지 /
            한국 밖이면 노란 줄 + 바꾸면 한국 안일 때 '순서 바꾸기' / 숫자가 아니면 / 좌표 없는 링크면 · 줄이 나올 때 0.2초 톡 (움직임 줄이기면 그냥) */}
        <CoordLine note={coordNote} check={fd ? checkCoords(v('lat'), v('lng')) : 'empty'} onSwap={swapCoords} />
        {/* ✏️ 정기 개선 2026-12-15 22:35: 안내 글을 휴대폰에 맞게 — 지도 링크도 되고, 휴대폰은 길게 눌러 좌표를 복사
            예전: '구글 지도에서 행사장을 오른쪽 클릭하면 나오는 좌표(예: 35.1890, 128.0814)를 위도 칸에 붙여넣으면 두 칸이 한 번에 채워집니다.' */}
        <p className="hint">
          {locMsg || '좌표(예: 35.1890, 128.0814)나 지도 링크를 위도 칸에 붙여 넣으면 두 칸이 한 번에 채워져요. 구글 지도에서 행사장을 길게 누르면(PC는 오른쪽 클릭) 좌표가 나와요.'}
        </p>
        {/* 넣은 주소·좌표가 맞는지 지도로 확인 (근무자 공고 화면에 나오는 지도와 같음) */}
        <div className="space-y-2">
          <button
            type="button"
            className="btn-gray btn-sm"
            onClick={() => {
              const f = formRef.current!
              const v = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim()
              const lat = Number(v('lat'))
              const lng = Number(v('lng'))
              const point = v('lat') && v('lng') && Number.isFinite(lat) && Number.isFinite(lng)
              const links = mapLinks({ name: v('location_name') || null, address: v('address') || null, lat: point ? lat : null, lng: point ? lng : null })
              setMapSrc(links?.embed ?? null)
              if (!links) setLocMsg('장소 이름이나 주소를 먼저 넣어 주세요.')
            }}
          >
            지도로 확인
          </button>
          {mapSrc && <iframe title="행사장 지도 미리보기" src={mapSrc} loading="lazy" className="block h-56 w-full animate-pop rounded-xl border border-line bg-bg" />}
        </div>
        <Check
          name="gps_required"
          label="현장에서만 근무 시작 가능"
          defaultChecked={job?.gps_required}
          hint="근무 시작 버튼을 누를 때 휴대폰 위치가 허용 반경 안이어야 합니다. 꺼 두면 위치만 기록합니다."
        />
        {/* ✏️ 정기 개선 2026-11-27 15:36: 새 공고 · 이 회사의 지난 공고가 '현장에서만 근무 시작'을 켜 뒀으면 한 번에 똑같이 (켜면 위치 안내가 바로 따라옴) */}
        {!job && recent?.gpsRequired && <SameAsLast name="gps_required" formRef={formRef} onPick={flash} />}
        {gpsNoPoint && (
          <div className="flex animate-pop items-center justify-between gap-3 rounded-xl bg-amber-50 px-3 py-2 text-amber-800" role="status" data-gps-need>
            <p className="min-w-0 text-xs">
              <b className="block text-[13px]">행사장 위치가 비어 있어요</b>
              <span className="block">위도·경도가 있어야 저장돼요</span>
            </p>
            <button type="button" className="btn btn-sm shrink-0 bg-white text-amber-800" disabled={locating} onClick={fillHere}>
              {locating ? '찾는 중…' : '현재 위치로'}
            </button>
          </div>
        )}
      </Fold>

      <Fold
        title="급여"
        open={isNew}
        // ✏️ 정기 개선 2026-12-30 06:35 — 새로 추가: 수정 화면은 급여 칸이 접혀 있어 2027년 최저임금 줄이 안 보임 → 제목 옆 작은 주황 칩 (pop 0.2초 · 움직임 줄이기면 없음) · 예전: badge 없음
        badge={
          low27 ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none" data-wage27-badge>
              📅 2027년 최저보다 낮음
            </span>
          ) : undefined
        }
        summary={brief(
          `${payType === 'daily' ? `일급 ${won(Number(v('daily_wage')))}` : `시급 ${won(Number(v('hourly_wage')))}`}${est ? ` · 하루 약 ${won(est.gross)}` : ''}`,
        )}
      >
        {/* ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 새 공고 — '최근 급여' 칩 (이 회사 지난 공고의 급여 형태·금액·1일 수당 · 새 회사면 내 다른 회사 값 '내 다른 회사')
            누르면 급여 형태·시급(또는 일급)·1일 수당과 이름을 한 번에 채움 (저장은 그대로 직접) · 지금 칸과 같은 값(기본 시급 · 수당 0)은 칩으로 안 보임
            한 줄로 옆으로 밀기 (360px에서 두 줄로 흔들리지 않게 · 기존 RecentChips scroll) */}
        {isNew && (() => {
          const pays = (recent?.pays ?? []).filter((p) => !(p.type === 'hourly' && p.wage === defaults.hourly_wage && !p.allowance)).slice(0, 3)
          if (!pays.length) return null
          return (
            <div className="mb-3" data-recent-pays-row>
              <RecentChips
                name="pays"
                scroll
                label={recent?.paysOther ? '내 다른 회사' : '최근'}
                items={pays.map((p) => ({ key: `${p.type}|${p.wage}|${p.allowance}|${p.label}`, text: payChipText(p) }))}
                onPick={(i) => {
                  const p = pays[i]
                  // 급여 형태 칸은 화면이 직접 관리하는 칸이라 DOM 값도 같이 바꿔 '하루 약'이 바로 새 형태로 계산되게
                  const sel = formRef.current?.elements.namedItem('pay_type')
                  if (sel instanceof HTMLSelectElement) sel.value = p.type
                  setPayType(p.type)
                  put({
                    [p.type === 'daily' ? 'daily_wage' : 'hourly_wage']: String(p.wage),
                    allowance: String(p.allowance),
                    ...(p.allowance && p.label ? { allowance_label: p.label } : {}),
                  })
                }}
              />
            </div>
          )
        })()}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="급여 형태">
            <select name="pay_type" className="input" value={payType} onChange={(e) => setPayType(e.target.value as Job['pay_type'])}>
              <option value="hourly">시급제</option>
              <option value="daily">일급제</option>
            </select>
          </Field>
          {/* 최저임금보다 적으면 저장 전에 바로 (저장하면 서버가 막음 · 일급은 근무시간 기준) */}
          <Field
            label="시급(원)"
            // ✏️ 정기 개선 2027-01-02 03:35: 근무일이 2027년이면(날짜 안 고른 새 공고는 오늘 기준 · hint27) 안내 글을 2027년 기준으로 (빨간 표시 기준 hourlyLow는 그대로)
            //   예전: hint={hourlyLow ? `최저 ${MIN_WAGE_2026.toLocaleString()}원 미만` : `2026년 최저 ${MIN_WAGE_2026.toLocaleString()}원`}
            hint={hourlyLow ? `최저 ${(hint27 ? MIN_WAGE_2027 : MIN_WAGE_2026).toLocaleString()}원 미만` : hint27 ? `2027년 최저 ${MIN_WAGE_2027.toLocaleString()}원` : `2026년 최저 ${MIN_WAGE_2026.toLocaleString()}원`}
            warn={hourlyLow}
            className={payType === 'hourly' ? '' : 'hidden'}
          >
            <input type="number" name="hourly_wage" className="input" defaultValue={job?.hourly_wage ?? defaults.hourly_wage} step={10} data-missing={hourlyLow ? '' : undefined} />
          </Field>
          <Field
            label="일급(원)"
            // ✏️ 정기 개선 2027-01-02 03:35: 근무일이 2027년이면(hint27) 글 속 최저 일급을 2027년 기준(minDaily27)으로 (빨간 표시 기준 dailyLow는 그대로)
            //   예전: hint={minDaily ? (dailyLow ? `최저 ${minDaily.toLocaleString()}원 미만` : `최저 ${minDaily.toLocaleString()}원 (${hoursOf(est?.paidMin ?? 0)})`) : undefined}
            hint={minDaily ? (dailyLow ? `최저 ${(hint27 ? minDaily27 : minDaily).toLocaleString()}원 미만` : `최저 ${(hint27 ? minDaily27 : minDaily).toLocaleString()}원 (${hoursOf(est?.paidMin ?? 0)})`) : undefined}
            warn={dailyLow}
            className={payType === 'daily' ? '' : 'hidden'}
          >
            <input type="number" name="daily_wage" className="input" defaultValue={job?.daily_wage || 100_000} step={1000} data-missing={dailyLow ? '' : undefined} />
          </Field>
          <Field label="휴게시간" hint={breakMode === 'auto' ? '4시간 이상 30분, 8시간 이상 1시간' : undefined}>
            <select name="break_mode" className="input" value={breakMode} onChange={(e) => setBreakMode(e.target.value as Job['break_mode'])}>
              <option value="auto">법정 자동</option>
              <option value="fixed">직접 지정</option>
              <option value="none">없음</option>
            </select>
          </Field>
          {breakMode === 'fixed' ? (
            <Field label="휴게(분)">
              <input type="number" name="break_minutes" className="input" defaultValue={job?.break_minutes || 60} min={0} max={240} step={10} />
            </Field>
          ) : (
            <Field label="근무시간 절사" hint={roundHint}>
              {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): 켜면 고르는 칸 대신 '1분 단위' (저장할 때 서버도 1분으로) — 예전: 늘 고르는 칸 */}
              {endOpen ? (
                <div className="input flex items-center text-sub" data-round-open-box>
                  1분 단위
                </div>
              ) : (
                <select name="round_unit" className="input" defaultValue={job?.round_unit ?? 30} onChange={(e) => setRoundUnit(Number(e.target.value))}>
                  <option value={1}>1분 단위</option>
                  <option value={10}>10분 단위</option>
                  <option value={15}>15분 단위</option>
                  <option value={30}>30분 단위</option>
                </select>
              )}
            </Field>
          )}
        </div>
        {/* ✏️ 정기 개선 2026-12-30 06:35 — 새로 추가: 2027년 근무일이 있는데 2027년 최저임금보다 낮으면 노란 한 줄 + '10,700원으로 맞추기' (칸만 채움 · 저장은 그대로 사람이 · 막지 않음)
            관리자 홈 '2027년 최저임금보다 낮은 공고'에서 #wage-2027로 오면 이 줄로 내려가 테두리 (기존 HashFocus) */}
        <HashFocus prefix="wage-2027" />
        <Wage27Line low={low27} daily={payType === 'daily' ? minDaily27 : 0} onFix={(name, to) => put({ [name]: String(to) })} />
        {/* ✏️ 정기 개선 2027-01-02 03:35 — 새로 추가: 회사 기본 시급이 오늘 최저보다 낮아 최저로 올려 넣었으면 한 줄로 알림 (새 공고 · 시급제 · 그 값 그대로일 때만) */}
        {!job && defaults.raisedFrom != null && payType === 'hourly' && !low27 && hourlyNow === defaults.hourly_wage && <WageRaisedLine to={defaults.hourly_wage} from={defaults.raisedFrom} />}
        {breakMode === 'fixed' && (
          <Field label="근무시간 절사" hint={roundHint} className="sm:w-1/4">
            {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): 위와 같음 — 예전: 늘 고르는 칸 */}
            {endOpen ? (
              <div className="input flex items-center text-sub" data-round-open-box>
                1분 단위
              </div>
            ) : (
              <select name="round_unit" className="input" defaultValue={job?.round_unit ?? 30} onChange={(e) => setRoundUnit(Number(e.target.value))}>
                <option value={1}>1분 단위</option>
                <option value={10}>10분 단위</option>
                <option value={15}>15분 단위</option>
                <option value={30}>30분 단위</option>
              </select>
            )}
          </Field>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="1일 수당(원)" hint="교통비·식대 등, 출근한 날마다">
            <input type="number" name="allowance" className="input" defaultValue={job?.allowance ?? 0} min={0} step={1000} />
          </Field>
          <Field label="수당 이름">
            <input name="allowance_label" className="input" defaultValue={job?.allowance_label ?? '교통비'} />
          </Field>
          <Field label="지급일 안내" className="col-span-2">
            <input name="pay_day" className="input" defaultValue={job?.pay_day ?? ''} placeholder="행사 종료 후 7일 이내 계좌 입금" />
            {/* ✏️ 정기 개선 2026-12-31 07:35: 이 회사 지난 공고에 지급일 안내가 없어 내 다른 회사 값이면 칩 이름만 '내 다른 회사' (예전: label="최근") */}
            {recent && <RecentChips name="pay_day" label={recent.payDaysOther ? '내 다른 회사' : '최근'} items={recent.payDays.map((s) => ({ key: s, text: s }))} onPick={(i) => put({ pay_day: recent.payDays[i] })} className="mt-1.5" />}
          </Field>
        </div>
        <Check
          name="early_clamp"
          label="일찍 누른 출근은 공고 시작 시각부터 인정"
          defaultChecked={job?.early_clamp}
          hint="일찍 도착해 버튼을 누른 시간을 근무로 치지 않습니다. 사전 교육·준비를 지시했다면 끄거나 해당 근무를 보정하세요."
        />
        {/* ✏️ 정기 개선 2026-11-27 13:36: 새 공고에서만 · 이 회사의 지난 공고가 켜 뒀으면 한 번에 똑같이 */}
        {!job && recent?.earlyClamp && <SameAsLast name="early_clamp" formRef={formRef} onPick={flash} />}
        <Check
          name="premium_enabled"
          label="연장·야간 가산수당 50% 적용 (상시 5인 이상 사업장)"
          defaultChecked={job ? job.premium_enabled : defaults.premium}
          hint="하루 8시간을 넘긴 시간과 22시~06시 근무시간에 시급의 50%를 더 줍니다. 시급제에만 적용됩니다."
        />
        {/* ✏️ 정기 개선 2026-12-11 18:35: 회사가 '상시 5인 이상'인데 시급제 공고에서 끄면 한 줄 + '다시 켜기' (새로 추가) */}
        {defaults.premium && payType === 'hourly' && <PremiumOff formRef={formRef} onPick={flash} />}
        {est && (
          // ✏️ 정기 개선 2027-01-01 16:35: relative 더함 (오른쪽 위 ▲/▼ 표시 자리) · 예전: className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700"
          <div className="relative rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
            {/* ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 칩·맞추기 버튼으로 바뀐 금액 '▲ 21,400원' / '▼ 8,000원' — 상자 오른쪽 위에 떠서 줄이 밀리지 않음
                글자는 ::before(data-diff)라 상자 글(innerText)은 예전 그대로 · 0.25초 톡 · 움직임 줄이기면 그냥 나타남 · 2.6초 뒤 사라짐 */}
            {estDiff && (
              <span
                key={estDiff.k}
                aria-hidden
                data-est-diff={estDiff.v > 0 ? 'up' : 'down'}
                data-diff={`${estDiff.v > 0 ? '▲' : '▼'} ${won(Math.abs(estDiff.v))}`}
                className={`pointer-events-none absolute -top-2.5 right-3 rounded-full px-2 py-0.5 text-[11px] leading-4 font-bold shadow-sm ring-1 before:content-[attr(data-diff)] animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none ${
                  estDiff.v > 0 ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200'
                }`}
              />
            )}
            {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '예정 종료까지 일하면' (예전: 늘 '공고 시간대로 일하면') */}
            {endOpen ? '예정 종료까지 일하면 하루' : '공고 시간대로 일하면 하루'}{' '}
            {/* ✏️ 정기 개선 2026-11-27 13:36: 시급·시간을 바꾸면 금액이 0.25초 톡 (바뀐 걸 바로 알게 · 움직임 줄이기면 없음) */}
            <b key={est.gross} className="inline-block animate-pop text-base [animation-duration:250ms]" data-est-gross>
              {won(est.gross)}
            </b> (휴게 {est.breakMin}분 제외 {minutesText(est.paidMin)}
            {est.overtimePay ? `, 연장 ${won(est.overtimePay)}` : ''}
            {est.nightPay ? `, 야간 ${won(est.nightPay)}` : ''}) <span className="whitespace-nowrap">· 세전</span>
          </div>
        )}
        {/* ✏️ 정기 개선 2026-12-15 18:35: 주휴 안내 한 줄 (근로소득 알바 공고 · 날짜가 있을 때만 · 새로 더함 — 예전: 없음)
            기간이 짧으면 '계약 3일 · 이 공고만으론 주휴 없음 (7일 미만)' · 길면 '주 15시간 넘게 일하고 개근하면 주휴수당이 붙어요' · 하루가 짧으면 '한 주 최대 n시간 · 15시간 미만'
            날짜·시간을 바꾸면 0.2초 톡 (움직임 줄이기면 없음) */}
        {weekly && (
          <p
            key={`${weekly.kind}${spanDays}${weekly.best}`}
            className="animate-[pop_0.2s_var(--ease-spring)_both] px-1 text-xs break-keep text-sub motion-reduce:animate-none"
            data-weekly-hint={weekly.kind}
          >
            <b className="font-semibold text-ink">{ed && spanDays > 1 ? `계약 ${spanDays}일` : '하루 공고'}</b>
            {weekly.kind === 'brief'
              ? ' · 이 공고만으론 주휴수당 없음 (7일 미만)'
              : weekly.kind === 'maybe'
                ? ' · 주 15시간 넘게 일하고 그 주를 개근하면 주휴수당이 붙어요'
                : ` · 한 주 최대 ${hoursOf(weekly.best)}이라 주휴수당 없음 (15시간 미만)`}
          </p>
        )}
      </Fold>

      <Fold
        title="세금 · 보험 공제"
        summary={brief(
          `${{ daily: '일용근로소득', business: '사업소득 3.3%', other: '기타소득 8.8%', none: '공제 없음' }[taxType]}${taxType === 'daily' && fd?.get('employment_insurance') ? ' · 고용보험 0.9%' : ''}`,
        )}
      >
        {audience === 'expert' && (
          <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
            전문가 의뢰는 <b>사업소득 3.3%</b>(소득세 3% + 지방소득세 0.3%)를 떼고 지급해요. 서류는 근로계약서 대신 <b>용역계약서</b>로 받아요.
          </p>
        )}
        <div className={`grid gap-2 sm:grid-cols-2 ${audience === 'expert' ? 'hidden' : ''}`}>
          {(
            [
              ['daily', '일용근로소득', '일급 15만원까지 비과세, 초과분 2.7% + 지방세. 근로계약 시 원칙'],
              ['business', '사업소득 3.3%', '전문가(용역) 계약일 때만'],
              ['other', '기타소득 8.8%', '일시적 강연·심사·출연 등 · 12만 5천원 이하 공제 없음'],
              ['none', '공제 없음', '세전 금액 그대로 지급'],
            ] as const
          ).map(([v, t, d]) => (
            <label key={v} className={`cursor-pointer rounded-xl border-2 px-4 py-3 ${taxType === v ? 'border-brand-500 bg-brand-50' : 'border-line'}`}>
              <input type="radio" name="tax_type" value={v} checked={taxType === v} onChange={() => setTaxType(v)} className="sr-only" />
              <span className="block font-semibold">{t}</span>
              <span className="text-xs text-sub">{d}</span>
            </label>
          ))}
        </div>
        {taxType === 'daily' && (
          <Check
            name="employment_insurance"
            label="고용보험 근로자 부담분 0.9% 공제"
            defaultChecked={job ? job.employment_insurance : true}
            hint="일용근로자도 고용보험 가입 대상입니다 (월 근로내용확인신고)."
          />
        )}
        {taxType === 'other' && (
          <p className="rounded-xl bg-brand-50 px-4 py-3 text-xs text-brand-700" data-other-income-note>
            지급액의 8.8%(소득세 8% + 지방소득세 0.8%)를 떼고 지급해요. 한 사람에게 이 공고로 주는 돈이 <b>12만 5천원 이하</b>면 세금이 없어요. 계속·반복되는 일은 기타소득이 아니라 사업소득이나 근로소득으로 봐요.
          </p>
        )}
        {taxType === 'business' && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
            근로계약서를 쓰고 출퇴근·업무 지시를 받는 근무자는 일반적으로 근로자로 봅니다. 3.3% 사업소득 처리는 실제 용역 계약일 때만 쓰세요.
          </p>
        )}
      </Fold>

      {/* ✏️ 정기 개선 2026-12-31 07:35: 다 비어 있고 내 다른 회사 복장·준비물 칩이 있으면 접힌 요약 끝에 '· 내 다른 회사 값 있음' (펼치기 전에 보이게 · 예전: 늘 '복장·준비물·현장 담당자') */}
      {/* ✏️ 정기 개선 2027-01-01 15:35: 현장 담당 번호가 비었고 대신 보일 회사 번호도 없으면 접힌 제목 옆에 '📞 연락처 없음' (펼치지 않아도 보이게 · 아래 칸의 안내와 같은 조건 · 채우면 사라짐 · 톡 0.25초, 움직임 줄이기면 그냥) · 예전: badge 없음 */}
      <Fold
        title="근무 안내"
        badge={
          !mgrPhone && !fallbackContact ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-amber-700 ring-1 ring-amber-200 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-contact-badge>
              📞 연락처 없음
            </span>
          ) : undefined
        }
        summary={brief(
          [v('dress_code') && `복장 ${v('dress_code')}`, v('supplies') && `준비물 ${v('supplies')}`, v('manager_name') && `담당 ${v('manager_name')}`]
            .filter(Boolean)
            .join(' · ') || (recent?.dressesOther || recent?.supplyOther ? '복장·준비물·현장 담당자 · 내 다른 회사 값 있음' : '복장·준비물·현장 담당자'),
        )}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="복장">
            <input name="dress_code" className="input" defaultValue={job?.dress_code ?? ''} placeholder="검정 바지, 운동화 (상의 스태프 티 지급)" />
            {/* ✏️ 정기 개선 2026-12-02 13:36: 새 공고 — 지난 공고의 복장 · 준비물 '최근' 칩 */}
            {/* ✏️ 정기 개선 2026-12-31 07:35: 복장·준비물도 내 다른 회사 값이면 칩 이름만 '내 다른 회사' (예전: label="최근") */}
            {recent && <RecentChips name="dress_code" label={recent.dressesOther ? '내 다른 회사' : '최근'} items={(recent.dresses ?? []).map((s) => ({ key: s, text: s }))} onPick={(i) => put({ dress_code: recent.dresses![i] })} className="mt-1.5" />}
          </Field>
          <Field label="준비물">
            <input name="supplies" className="input" defaultValue={job?.supplies ?? ''} placeholder="신분증, 보조배터리" />
            {recent && <RecentChips name="supplies" label={recent.supplyOther ? '내 다른 회사' : '최근'} items={(recent.supplyList ?? []).map((s) => ({ key: s, text: s }))} onPick={(i) => put({ supplies: recent.supplyList![i] })} className="mt-1.5" />}
          </Field>
          <Field label="현장 담당자">
            {/* ✏️ 정기 개선 2026-12-04 07:36: 칸에 '담당'을 그대로 적는 일이 있어 이름을 적는 칸인 걸 보이게 (예전: placeholder 없음) */}
            <input name="manager_name" className="input" defaultValue={job?.manager_name ?? ''} placeholder="이름 (예: 김현장)" />
          </Field>
          <Field
            label="담당자 연락처"
            hint={
              mgrPhone ? undefined : (
                // 두 줄이 되면 고르게 (마지막 줄에 '가 보여요'만 남지 않게)
                <span className="block text-balance">{fallbackContact ? `비우면 근무자에게 회사 번호(${fallbackContact})가 보여요` : '비우면 근무 날 근무자가 연락할 번호가 없어요'}</span>
              )
            }
            warn={!mgrPhone && !fallbackContact}
          >
            <input
              name="manager_phone"
              className="input"
              inputMode="tel"
              placeholder="010-1234-5678"
              onInput={(e) => {
                onPhoneInput(e)
                setMgrPhone(e.currentTarget.value.replace(/\D/g, '').length > 0)
              }}
              defaultValue={phoneShown(job?.manager_phone)}
            />
          </Field>
        </div>
        {recent && (
          <RecentChips
            name="manager"
            label="최근 담당"
            items={recent.managers.map((m) => ({ key: `${m.name}|${m.phone}`, text: [m.name, phoneShown(m.phone)].filter(Boolean).join(' ') }))}
            onPick={(i) => put({ manager_name: recent.managers[i].name, manager_phone: phoneShown(recent.managers[i].phone) })}
          />
        )}
        {/* ✏️ 정기 개선 2027-01-01 15:35 (새로 추가): 현장 담당자 이름·번호가 둘 다 비어 있으면 '나로 채우기' 칩 (내 이름·번호를 두 칸에 넣기만 · 저장은 그대로 '등록/저장'을 눌러야 · 최근 담당에 내 번호가 있으면 없음)
            넣은 뒤엔 '✓ 내 이름·번호를 넣었어요 · 다른 분이면 고쳐 주세요' 한 줄 (처음엔 '· 현장 담당이 따로 있으면 고쳐 주세요') (톡 0.25초 · 움직임 줄이기면 그냥 나타남) */}
        {me && mgrEmpty && !(recent?.managers ?? []).some((m) => m.phone.replace(/\D/g, '') === me.phone.replace(/\D/g, '')) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5" data-me-fill>
            <span className="shrink-0 text-xs font-semibold text-mute">바로 넣기</span>
            <button
              type="button"
              className="max-w-[15rem] truncate rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-sub transition hover:border-brand-500 hover:text-brand-700 active:scale-95"
              onClick={() => {
                put({ manager_name: me.name, manager_phone: phoneShown(me.phone) })
                setMgrPhone(true)
                setMeDone(true)
              }}
            >
              🙋 나 · {me.name} {phoneShown(me.phone)}
            </button>
          </div>
        )}
        {me && meDone && !mgrEmpty && (
          <p className="mt-1.5 text-xs text-emerald-700" data-me-filled>
            {/* ✏️ 정기 개선 2027-01-01 15:35 (같은 회차 다듬기): 360px에서 '있으면 / 고쳐 주세요'로 어색하게 끊겨서 뒷말을 짧게 · 두 덩어리로 묶어 '·' 에서만 줄이 바뀜
                예전 글: ✓ 내 이름·번호를 넣었어요 · 현장 담당이 따로 있으면 고쳐 주세요 */}
            <span className="whitespace-nowrap"><span className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] font-bold motion-reduce:animate-none">✓</span> 내 이름·번호를 넣었어요 ·</span> <span className="whitespace-nowrap">다른 분이면 고쳐 주세요</span>
          </p>
        )}
      </Fold>

      {/* ✏️ 사용자 요청 2026-12-22: '일 특징' 줄은 위 칩에서 고치므로 추가 조건 목록에서는 뺌 · 예전: initial={job?.conditions ?? []} */}
      {/* ✏️ 사용자 요청 2026-12-22 (#187): '역할' 줄도 위 칸에서 고치므로 목록에서 뺌 · 예전: initial={splitTraits(job?.conditions).rest} */}
      {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '종료 시각: 행사 끝날 때까지' 줄도 위 체크에서 고치므로 목록에서 뺌 · 예전: initial={splitRole(splitTraits(job?.conditions).rest).rest} */}
      <PostingEditor initial={withoutEndOpen(splitRole(splitTraits(job?.conditions).rest).rest)} hidden={job?.hidden_fields ?? []} recent={job ? [] : (recent?.conditions ?? [])} />

      <Fold
        id="docs"
        title="모집 마감 후 서명받을 서류"
        className="space-y-3"
        summary={brief(
          [CONTRACT_TEXT[contractMethod] && `계약서 ${CONTRACT_TEXT[contractMethod]}`, docTitles.length ? docTitles.join(', ') : contractMethod === 'app' ? '⚠️ 없음 (근로계약서는 꼭 받아야 해요)' : '']
            .filter(Boolean)
            .join(' · '),
        )}
      >
        {/* 근로계약서 받는 방법 (앱 전자서명 / 종이 / 모두싸인 등) */}
        <div>
          <p className="label">근로계약서 받는 방법</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {(
              [
                ['app', '앱에서 전자서명', '모집이 끝나면 앱으로 서명 요청'],
                ['paper', '종이(서면)로 받기', '현장에서 종이에 작성'],
                ['external', '다른 서비스', '모두싸인 등 전자계약'],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-xl px-3.5 py-3 ring-1 transition ${
                  contractMethod === value ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-white ring-line'
                }`}
              >
                <input
                  type="radio"
                  name="contract_method"
                  value={value}
                  defaultChecked={(job?.contract_method ?? 'app') === value}
                  className="sr-only"
                />
                <span className="block text-sm font-bold">{label}</span>
                <span className="block text-xs text-mute">{hint}</span>
              </label>
            ))}
          </div>
          {contractMethod === 'external' && (
            <div className="mt-3">
              <Field label="서명 링크 (선택)">
                <input name="contract_url" className="input" inputMode="url" placeholder="https://..." defaultValue={job?.contract_url ?? ''} />
              </Field>
              <p className="hint">모두싸인에서 근무자마다 문자·카톡으로 링크를 보내면 비워 두세요. 근무자 앱에는 ‘모두싸인 등에서 온 링크로 서명해 주세요’라고 안내돼요.</p>
            </div>
          )}
          {contractMethod !== 'app' && (
            <p className="hint mt-2">
              앱에서는 근로계약서 서명을 요청하지 않아요. 받은 뒤 공고의 ‘서류’ 탭에서 사람마다 ‘받음’을 눌러 기록해 주세요. 출퇴근 화면에 아직 안 받은 사람이 표시돼요.
            </p>
          )}
        </div>
        <p className="label mt-1">{contractMethod === 'app' ? '앱에서 서명받을 서류' : '앱에서 서명받을 서류 (근로계약서 서식은 빠져요)'}</p>
        {/* 서식이 없거나(처음 쓰는 회사) 앱 서명인데 계약서 서식이 없으면: 서류 메뉴로 나가지 않고 여기서 바로 불러오기 — 정기 개선 2026-11-25 10:35
            (예전 한 줄 '등록된 서식이 없습니다. 서류 서식 메뉴에서 기본 서식을 불러오세요.'를 이 줄로 바꿈) */}
        {(tpls.length === 0 || (contractMethod === 'app' && !tpls.some((t) => t.kind === (audience === 'expert' ? 'service' : 'contract')))) && (
          <div className="rounded-xl bg-amber-50 px-3 py-2 text-sm ring-1 ring-amber-200" data-tpl-missing>
            {/* 360px에서 한 줄 (말은 짧게 · 버튼은 '불러오기') */}
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-semibold text-amber-900">
                {tpls.length === 0 ? '기본 서식이 아직 없어요' : `${audience === 'expert' ? '용역' : '근로'}계약서 서식이 없어요`}
              </span>
              <button type="button" onClick={restoreTpls} disabled={tplState === 'busy'} className="btn-white btn-sm tap shrink-0 transition active:scale-95" data-tpl-restore>
                {tplState === 'busy' ? '불러오는 중…' : '불러오기'}
              </button>
            </div>
            {/* 여러 회사를 맡은 관리자: 내 다른 회사에서 쓰던 계약서를 바로 가져오기 (기본 서식 대신 · 정기 개선 2026-11-25 12:35) */}
            {otherTpls.some((t) => t.kind === (audience === 'expert' ? 'service' : 'contract')) && (
              <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs" data-tpl-other>
                <span className="shrink-0 text-amber-800">또는 내 다른 회사 것</span>
                <span className="flex min-w-0 gap-1.5">
                  {otherTpls
                    .filter((t) => t.kind === (audience === 'expert' ? 'service' : 'contract'))
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => copyTpl(t.id)}
                        disabled={copying !== null}
                        className={`tap min-w-0 truncate rounded-full bg-white px-2.5 py-1 font-semibold text-brand-700 ring-1 ring-brand-200 transition active:scale-95 disabled:opacity-60 ${copying === t.id ? 'animate-pulse' : ''}`}
                        data-tpl-copy={t.id}
                      >
                        {copying === t.id ? '가져오는 중…' : `${t.company} · ${t.title}`}
                      </button>
                    ))}
                </span>
              </div>
            )}
            {tplState === 'fail' && <p className="mt-1 text-xs text-rose-600">불러오지 못했어요 · 다시 눌러 주세요</p>}
          </div>
        )}
        {tplCopied && (
          <p className="animate-pop text-sm font-semibold text-emerald-700" data-tpl-copied>
            ✓ {tplCopied.from}에서 가져왔어요
            {tplCopied.named && <span className="block text-xs font-normal text-amber-700">{`글에 '${tplCopied.from}' 이름이 그대로 있어요 · 서류 메뉴에서 고쳐 주세요`}</span>}
          </p>
        )}
        {tplAdded !== null && (
          <p className="animate-pop text-sm font-semibold text-emerald-700" data-tpl-restored>
            {tplAdded ? `✓ 기본 서식 ${tplAdded}개를 불러왔어요` : '✓ 기본 서식이 이미 모두 있어요'}
          </p>
        )}
        {tpls.map((t) => {
          const fresh = freshTpl.indexOf(t.id)
          return (
            // 방금 불러온 서식은 차례로 올라옴 (0.25초 · 움직임 줄이기면 바로) · 계약서·기본 서식은 미리 체크
            <div key={t.id} className={fresh >= 0 ? 'animate-[rise_0.25s_ease-out_both]' : undefined} style={fresh >= 0 ? { animationDelay: `${fresh * 60}ms` } : undefined} data-tpl-fresh={fresh >= 0 ? '' : undefined}>
              <Check
                name="required_docs"
                value={t.id}
                label={contractMethod !== 'app' && t.kind === 'contract' ? `${t.title} (${CONTRACT_TEXT[contractMethod]}로 받으므로 앱에선 안 받음)` : t.title}
                defaultChecked={fresh >= 0 ? (audience === 'expert' ? t.kind === 'service' : t.is_default || t.kind === 'contract') : job ? job.required_docs.includes(t.id) : t.is_default}
                // ✏️ 정기 개선 2026-12-09 14:35: 앱으로 받는 계약서인데 꼭 넣을 칸이 빠졌으면 노란 한 줄 (고치는 곳은 서류 메뉴 · 쓰던 공고를 잃지 않게 링크 없음) · 새로 추가
                warn={
                  t.gaps?.length && (t.kind === 'service' || contractMethod === 'app')
                    ? `! 서식에 ${t.gaps.length <= 3 ? `${t.gaps.join('·')} 칸이` : `꼭 넣을 칸 ${t.gaps.length}개가`} 없어요 · 서류 메뉴에서 고쳐요`
                    : undefined
                }
              />
            </div>
          )
        })}
        <p className="hint">체크한 서류에 서명해야 근무 시작 버튼이 열립니다. 근로계약서는 근로기준법 제17조에 따라 꼭 서면(종이 또는 전자문서)으로 주어야 합니다.</p>
      </Fold>

      {/* ✏️ 정기 개선 2026-11-27 15:36: 접힌 채로도 '지난 공고는 바로 확정'이 보이게 (켜면 사라짐 · 0.25초 톡) */}
      <Fold
        title="공개 설정"
        summary={brief(`${STATUS_TEXT[v('status')] ?? ''}${fd?.get('auto_approve') ? ' · 지원하면 바로 확정' : ' · 관리자가 확정'}`)}
        badge={
          !job && recent?.autoApprove && !fd?.get('auto_approve') ? (
            <span className="badge animate-pop whitespace-nowrap bg-brand-50 text-brand-700 [animation-duration:250ms]" data-fold-last="auto_approve">
              지난 공고는 바로 확정
            </span>
          ) : undefined
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="상태">
            <select name="status" className="input" defaultValue={job?.status ?? 'open'}>
              <option value="open">모집중 (목록에 공개)</option>
              <option value="closed">모집마감 (목록에 보이되 지원 불가)</option>
              <option value="draft">임시저장 (비공개)</option>
              <option value="done">종료</option>
              {job?.status === 'cancelled' && <option value="cancelled">행사 취소</option>}
            </select>
          </Field>
        </div>
        <Check name="auto_approve" label="지원하면 바로 확정 (모집 인원까지)" defaultChecked={job?.auto_approve} hint="끄면 관리자가 지원자를 보고 확정합니다." />
        {/* ✏️ 정기 개선 2026-11-27 15:36: 새 공고 · 이 회사의 지난 공고가 '지원하면 바로 확정'을 켜 뒀으면 한 번에 똑같이 */}
        {!job && recent?.autoApprove && <SameAsLast name="auto_approve" formRef={formRef} onPick={flash} />}
      </Fold>

      {/* 고칠 때: 일정·장소·급여가 바뀌면 확정자·지원자에게 바로 알림 (오타만 고칠 때는 끌 수 있게) */}
      {job && job.status !== 'cancelled' && (
        // ✏️ 정기 개선 2026-12-10 15:35: id(저장 버튼 위 한 줄을 누르면 여기로) · 문구를 실제 보내는 항목에 맞게 · 아래에 바뀐 내용 미리 보기
        <div id="change-preview" className="card scroll-mt-20 p-4">
          <Check
            name="notify_change"
            value="1"
            defaultChecked
            label="바뀐 내용을 확정자·지원자에게 알리기" // ✏️ 정기 개선 2026-12-10 15:35 · 예전: "날짜·시간·장소·급여가 바뀌면 확정자·지원자에게 알리기" (집결·복장·준비물도 함께 보내고 있었음)
            hint="앱 문의함과 휴대폰 알림으로 보내요. 오타만 고칠 때는 꺼 주세요." // ✏️ 정기 개선 2026-12-10 15:35 · 예전: "바뀐 내용(이전 → 변경)을 앱 문의함과 휴대폰 알림으로 보내요. 오타만 고칠 때는 꺼 주세요." (이전 → 변경은 아래 미리 보기로)
          />
          {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간만 바뀌어도 '계속할지 물어봐요' (서버와 같음) · 예전: c.key === 'time'만 */}
          <ChangePreview changes={changes} state={sendSt} approved={approved} applied={applied} timeAsk={changes.some((c) => c.key === 'time' || c.key === 'daytimes') && approved > 0} />
        </div>
      )}

      {/* 휴대폰: 아래 탭 위에 붙음 (탭에 가려 버튼이 안 보이던 것) · 키보드가 올라오면 탭이 숨어 그만큼 내려감 */}
      <div className="sticky bottom-[calc(var(--tabbar-space)+8px)] z-10 pt-2 sm:bottom-3" data-job-submit>
        {/* ✏️ 정기 개선 2026-12-10 15:35: 공고 수정 — 저장 전에 '바뀐 것 n개 · n명에게 알려요' 한 줄 (누르면 미리 보기 칸으로) */}
        {job && <ChangePill n={changes.length} state={sendSt} to={approved + applied} targetId="change-preview" />}
        <FormMessage state={state} />
        {/* ✏️ 정기 개선 2026-12-30 21:35: 2027년 최저임금으로 저장이 막혔으면 오류 바로 아래 '…으로 맞추기 · 급여 칸 보기 ›' (새로 추가 · 오류 글·버튼은 그대로) */}
        <SaveFix27 state={state} low={low27} onFix={(name, to) => put({ [name]: String(to) })} />
        {/* ✏️ 정기 개선 2027-01-02 20:35 (새로 추가): 빈 필수 칸이 접힌 칸 안에 있으면 '공고 등록'을 눌러도 아무 안내가 없던 문제 → 그 칸을 펼쳐 데려가고 '빈 필수 칸 n개 · 공고 제목 ›' 한 줄 (위 onInvalidCapture·검사 규칙은 그대로) */}
        <RequiredJump formRef={formRef} />
        <SubmitButton className="btn-primary mt-2 w-full py-3.5 text-base shadow-lg" pendingText="저장 중…" track={job ? '공고 저장' : '공고 등록'}>
          {job ? (
            '공고 저장'
          ) : company ? (
            // 두 줄: 할 일(공고 등록)은 크게, 올라갈 회사는 아래 작게 (긴 회사 이름은 줄임)
            <span className="flex min-w-0 flex-col items-center leading-tight">
              <span>공고 등록</span>
              <span className="max-w-full truncate text-xs font-medium text-white/80" data-job-submit-company>
                {company}
              </span>
            </span>
          ) : (
            '공고 등록'
          )}
        </SubmitButton>
      </div>
    </form>
  )
}
