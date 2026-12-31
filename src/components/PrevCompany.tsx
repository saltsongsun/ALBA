'use client'
// ✏️ 정기 개선 2026-12-31 23:35 새 파일: 회사 여러 곳 관리자 — 위 줄 회사 고르기 옆 '방금 본 회사로 한 번에' 단추
// · 회사를 바꾼 뒤 바로 전 회사로 돌아갈 때 고르기 목록을 열고 찾지 않아도 되게 (한 번 누르면 돌아감 · 다시 누르면 또 바뀜)
// · 이 휴대폰(브라우저)에 '회사 id + 시각'만 적어 둠 — 이름·숫자는 적지 않음. 보이는 이름은 서버가 준 내 회사 목록에서만 찾음
//   (목록에 없는 회사·12시간 넘은 기록·지금 회사는 안 보임 · 바꾸는 건 예전 회사 고르기와 같은 switchCompany — 서버가 다시 확인)
// · 저장 안 한 내용이 있으면 첫 번째 누름은 멈추고 아래 저장 막대가 알려 줌 (4초 안에 다시 누르면 바꿈 — 회사 고르기와 같음)
// · 보던 달·주·탭은 그대로 (keepPeriod) · 나타날 때 0.25초 톡 · 누르면 살짝 작아짐 0.15초 · 바꾸는 중 도는 고리 · 움직임 줄이기면 모두 없음
// · 360px에서는 첫 글자 동그라미만 (이름은 넓은 화면에서만) — 위 줄이 두 줄이 되거나 옆으로 넘치지 않게
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { switchCompany } from '@/app/actions/company'
import { roJosa } from '@/lib/format'
import { keepPeriod } from './company'
import CompanyMark, { companyParts } from './CompanyMark'

const KEY = 'admin-co-trail'
const SPAN = 12 * 3600_000

type Trail = { id: string; at: number }[]
function readTrail(): Trail {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is { id: string; at: number } => !!x && typeof x.id === 'string' && typeof x.at === 'number').slice(0, 8) : []
  } catch {
    return []
  }
}

export default function PrevCompany({ companies, current }: { companies: { id: string; name: string }[]; current: string }) {
  const path = usePathname()
  const backRef = useRef<HTMLInputElement>(null)
  const armedUntil = useRef(0)
  const [prev, setPrev] = useState<{ id: string; name: string } | null>(null)
  useEffect(() => {
    const now = Date.now()
    const t = readTrail()
    // 방금 떠난 회사(맨 앞 기록)는 떠난 시각으로
    if (t[0] && t[0].id !== current) t[0] = { id: t[0].id, at: now }
    const mine = new Set(companies.map((c) => c.id))
    const rest = t.filter((x) => x.id !== current && mine.has(x.id) && now - x.at < SPAN)
    setPrev(rest[0] ? (companies.find((c) => c.id === rest[0].id) ?? null) : null)
    try {
      localStorage.setItem(KEY, JSON.stringify([{ id: current, at: now }, ...rest].slice(0, 8)))
    } catch {}
  }, [current, companies])
  if (!prev) return null
  const short = companyParts(prev.name).core.trim() || prev.name
  return (
    <form action={switchCompany} className="-ml-1 shrink-0" data-prev-company={prev.id}>
      <input type="hidden" name="company" value={prev.id} />
      <input ref={backRef} type="hidden" name="back" value={path} />
      <PrevButton
        key={prev.id}
        name={prev.name}
        label={`‘${short}’${roJosa(short)} 돌아가기 · 방금 본 회사`}
        short={short}
        onPress={(e) => {
          if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
            e.preventDefault()
            armedUntil.current = Date.now() + 4000
            window.dispatchEvent(new Event('unsaved:switch'))
            return
          }
          const kept = keepPeriod(path, window.location.search)
          if (backRef.current) backRef.current.value = path + kept
        }}
      />
    </form>
  )
}

function PrevButton({ name, short, label, onPress }: { name: string; short: string; label: string; onPress: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      title={label}
      onClick={onPress}
      data-prev-company-go
      className="flex h-8 animate-[pop_0.25s_ease-out_both] items-center gap-0.5 rounded-full bg-white py-0.5 pr-1 pl-1.5 text-xs font-bold text-sub ring-1 ring-line transition duration-150 hover:text-brand-600 active:scale-90 disabled:opacity-70 motion-reduce:animate-none motion-reduce:transition-none"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 6 4.5 9.5 8 13" />
        <path d="M5 9.5h6.5a4 4 0 0 1 0 8H10" />
      </svg>
      <span className="relative shrink-0">
        <CompanyMark name={name} className="size-6 rounded-full text-[11px]" />
        {pending && <span className="pointer-events-none absolute -inset-[3px] animate-spin rounded-full border-2 border-brand-100 border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" />}
      </span>
      <span className="hidden max-w-24 truncate pr-1 sm:inline">{short}</span>
    </button>
  )
}
