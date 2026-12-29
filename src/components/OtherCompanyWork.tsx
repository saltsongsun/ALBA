'use client'

/**
 * ✏️ 정기 개선 2026-12-06 11:35 (새로 만든 파일 · 예전: 없음)
 * 근무자 정보(관리자): 내가 함께 맡은 다른 회사에서 이 사람이 일한 날 — 칩 하나로 짧게, 누르면 회사별로 펼침
 * - 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사는 빼고) · 이 회사만 맡은 관리자에겐 안 보임 (서버에서 거름)
 * - 회사 한 곳: '다른 회사 둘째 3일' · 여러 곳: '내 다른 회사 2곳 · 5일'
 * - 펼친 목록은 사진 아래 카드 전체 너비 (OtherCompanyWorkList)
 * - 펼칠 때 0.2초 아래로 · 화살표 0.2초 돌기 · 움직임 줄이기면 없음
 */
import { useEffect, useSyncExternalStore } from 'react'
import { companyParts } from './CompanyMark'

export type OtherWork = { id: string; name: string; days: number; last: string }

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

// 칩(사진 옆 좁은 칸)과 펼친 목록(카드 전체 너비 · 사진 아래)이 같은 열림 상태를 씀 — 360px에서 목록이 좁은 칸에 끼어 잘리지 않게
let openNow = false
const subs = new Set<() => void>()
const setOpen = (v: boolean) => {
  openNow = v
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}
const useOpen = () => useSyncExternalStore(subscribe, () => openNow, () => false)

export default function OtherCompanyWork({ rows }: { rows: OtherWork[] }) {
  const open = useOpen()
  // 다른 화면으로 갔다 오면 접힌 채로
  useEffect(() => () => setOpen(false), [])
  if (!rows.length) return null
  const total = rows.reduce((n, r) => n + r.days, 0)
  const one = rows.length === 1 ? rows[0] : null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!openNow)}
        aria-expanded={open}
        aria-controls="other-company-work"
        className="tap inline-flex max-w-full animate-pop items-center gap-1 rounded-lg bg-brand-50 px-2 py-0.5 text-brand-700 [animation-duration:250ms] motion-reduce:animate-none"
        data-worker-other={rows.length}
      >
        {one ? (
          <>
            <span className="shrink-0">다른 회사</span>
            <b className="min-w-0 truncate font-bold">{companyParts(one.name).core}</b>
            <span className="shrink-0">{one.days}일</span>
          </>
        ) : (
          <span className="whitespace-nowrap">
            내 다른 회사 {rows.length}곳 · {total}일
          </span>
        )}
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className={`size-3 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
    </>
  )
}

/** 펼친 목록: 카드 전체 너비 (사진 아래) · 회사 · 근무 n일 · 마지막 M/D */
export function OtherCompanyWorkList({ rows }: { rows: OtherWork[] }) {
  const open = useOpen()
  if (!open || !rows.length) return null
  return (
    <div
      id="other-company-work"
      className="animate-slide-down rounded-xl bg-bg px-3.5 py-2.5 [animation-duration:200ms] motion-reduce:animate-none"
      data-worker-other-list
    >
      {/* ✏️ 정기 개선 2026-12-30 01:35: 줄마다 밑에 얇은 막대 (가장 많이 일한 회사 = 꽉 참 · 일한 날 비율) — 0.25초 왼쪽부터 자람 · 움직임 줄이기면 바로
          예전: <ul className="space-y-1"> · <li className="flex items-baseline gap-2 text-sm"> (막대 없음 · 글자·순서는 그대로) */}
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={r.id} className="relative flex items-baseline gap-2 pb-1 text-sm" data-worker-other-row>
            <b className="min-w-0 flex-1 truncate font-semibold">{r.name}</b>
            <span className="shrink-0 whitespace-nowrap text-sub tabular-nums">
              근무 <b className="font-semibold text-emerald-700">{r.days}일</b> · 마지막 {md(r.last)}
            </span>
            <i aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-line" />
            <i
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 origin-left animate-grow rounded-full bg-emerald-500/70 [animation-duration:250ms] motion-reduce:animate-none"
              style={{ width: `${Math.max(6, Math.round((r.days / Math.max(...rows.map((x) => x.days), 1)) * 100))}%`, animationDelay: `${i * 40}ms` }}
              data-worker-other-bar
            />
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-xs text-mute">내가 함께 맡은 회사 기록만 보여요 · 이 회사만 맡은 관리자에겐 안 보여요</p>
    </div>
  )
}
