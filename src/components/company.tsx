'use client'

import { usePathname } from 'next/navigation'
import { useActionState, useEffect, useRef, useState } from 'react' // ✏️ 정기 개선 2026-12-03 16:36: useEffect·useState (같은 이름 알림 · 만든 회사로 내려가기)
import { useFormStatus } from 'react-dom' // ✏️ 정기 개선 2026-12-21 06:35: 회사 바꾸는 중 표시 (새로 더함)
import { addCompanyAdmin, createCompany, switchCompany } from '@/app/actions/company'
import BizNoField from './BizNoField'
// ✏️ 정기 개선 2026-11-30 17:36: 회사 고르기 옆 첫 글자 표시
import CompanyMark, { companyParts } from './CompanyMark' // ✏️ 정기 개선 2026-12-03 16:36: companyParts (같은 이름 비교)
import { onPhoneInput } from './phoneTyping'
import { FormMessage, SubmitButton } from './ui'

/**
 * ✏️ 정기 개선 2026-12-21 06:35: 회사를 바꿔도 보던 달·주·탭 그대로 — 정산(?month=)·주휴(?w=)·공고 목록(?tab=지난/임시) 화면의 이 값만
 * 모양이 맞을 때만 붙임 (서버 switchTarget도 같은 모양만 받음 · 회사 확인은 그대로). 다른 화면·다른 값은 예전처럼 주소만 보냄
 */
export function keepPeriod(path: string, search: string): string {
  const q = new URLSearchParams(search)
  if (path === '/admin/reports') {
    const m = q.get('month') ?? ''
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? `?month=${m}` : ''
  }
  if (path === '/admin/weekly') {
    const w = q.get('w') ?? ''
    return /^\d{4}-\d{2}-\d{2}$/.test(w) ? `?w=${w}` : ''
  }
  if (path === '/admin/jobs') {
    const t = q.get('tab')
    return t === 'past' || t === 'draft' ? `?tab=${t}` : ''
  }
  return ''
}

/**
 * ✏️ 정기 개선 2026-12-21 06:35: 회사를 고른 순간부터 새 화면이 올 때까지 — 동그라미가 고른 회사 첫 글자로 바로 바뀌고(0.25초 톡) 둘레에 도는 고리
 * 예전: 고른 뒤 새 화면이 올 때까지 아무 표시가 없어 한 번 더 고르거나 멈춘 줄 알기 쉬웠음 (링크가 아니라 위 진행 막대도 안 나옴)
 * 움직임 줄이기면 톡·회전 없이 고리만 보임 · 글자 표시(data-company-mark)는 예전처럼 하나만
 */
function SwitchMark({ current, companies, other }: { current: string; companies: { id: string; name: string }[]; other: number }) {
  const { pending, data } = useFormStatus()
  const picked = pending ? String(data?.get('company') ?? current) : current
  const switching = pending && picked !== current
  return (
    <span aria-hidden className="relative shrink-0" data-switcher-mark>
      <CompanyMark
        key={picked}
        name={companies.find((c) => c.id === picked)?.name ?? '?'}
        className="size-6 animate-pop rounded-full text-xs [animation-duration:250ms] motion-reduce:animate-none"
      />
      {switching && (
        <span data-switching className="pointer-events-none absolute -inset-[3px] animate-spin rounded-full border-2 border-brand-100 border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" />
      )}
      {other > 0 && !switching && <span data-other-unread className="absolute -top-0.5 -right-1 size-2 animate-pop rounded-full bg-rose-500 ring-2 ring-white" />}
    </span>
  )
}

/** 관리자 화면 위 회사 고르기 (고르면 바로 그 회사 화면으로 — 보던 메뉴 그대로) */
export function CompanySwitcher({
  companies,
  current,
  unread = {},
  waiting = {},
  lapsed = {},
  unsigned = {},
  join = {},
  events = {},
}: {
  companies: { id: string; name: string }[]
  current: string
  unread?: Record<string, number>
  /** 다른 회사에서 확정을 기다리는 지원자 수 */
  waiting?: Record<string, number>
  /** 다른 회사의 끝난 행사에서 결과를 못 들은 대기 지원자 수 (대시보드 '결과 안 알림'과 같음 · 점은 안 켬 — 새로 온 일이 아니라서) */
  lapsed?: Record<string, number>
  /** 다른 회사 오늘 행사에서 서명 안 한 사람 수 (서명 전이면 근무 시작이 막힘) */
  unsigned?: Record<string, number>
  /** 내가 대표인 다른 회사에 승인을 기다리는 관리자 가입 신청 수 (점도 켬 — 새로 온 일이라서) */
  join?: Record<string, number>
  /** 다른 회사의 행사: '오늘 행사 2' · '내일 행사 1' 같은 짧은 말 (알림 점은 안 켬 — 새로 온 일이 아니라서) */
  events?: Record<string, string>
}) {
  const path = usePathname()
  // 쓴 내용이 있을 때 한 번 멈춘 뒤 다시 고를 수 있는 때까지
  const armedUntil = useRef(0)
  const backRef = useRef<HTMLInputElement>(null) // ✏️ 정기 개선 2026-12-21 06:35 (새로 더함)
  // 다른 회사에 새 문의·확정 대기 지원자가 있으면 점 + 고르기 목록에 '· 새 문의 N · 대기 N'
  const other = Object.values(unread).reduce((n, x) => n + x, 0) + Object.values(waiting).reduce((n, x) => n + x, 0) + Object.values(join).reduce((n, x) => n + x, 0)
  return (
    // ✏️ 정기 개선 2026-12-21 06:35: group/sw — 바꾸는 중에는 고르기 칸을 살짝 흐리게 (0.15초) · 예전: className="min-w-0"
    <form action={switchCompany} className="group/sw min-w-0">
      {/* 보고 있던 메뉴에 그대로 남도록 (서버에서 정해 둔 메뉴만 받음) */}
      {/* ✏️ 정기 개선 2026-12-21 06:35: ref — 고르는 순간 보던 달·주·탭(keepPeriod)을 붙여 보냄 (예전: ref 없이 주소만 · 기본값은 그대로 주소만) */}
      <input ref={backRef} type="hidden" name="back" value={path} />
      <label className="flex min-w-0 items-center gap-1.5 text-sm">
        {/* ✏️ 정기 개선 2026-11-30 17:36: 🏢 그림 글자 대신 지금 회사의 첫 글자 동그라미 (근무자 화면·회사 설정 미리보기와 같은 표시 · 회사를 바꾸면 그 글자로 0.25초 톡 · 움직임 줄이기면 없음)
            예전: 어느 회사든 같은 🏢 — 회사 이름 칸이 좁게 잘려도 첫 글자로 지금 회사를 알아보게 */}
        {/* ✏️ 정기 개선 2026-12-21 06:35: 같은 표시를 SwitchMark로 옮김 + 바꾸는 중 표시 (예전: 여기 바로 <span data-switcher-mark><CompanyMark key={current} …/>{빨간 점}</span>) */}
        <SwitchMark current={current} companies={companies} other={other} />
        <span className="sr-only">회사</span>
        {/* key: 다른 곳(대시보드 안내 등)에서 회사를 바꿔도 고르기 칸이 지금 회사로 맞춰지게 */}
        <select
          key={current}
          name="company"
          defaultValue={current}
          aria-label="회사 고르기"
          // ✏️ 정기 개선 2026-12-21 06:35: 끝에 바꾸는 중 흐림 더함 (group-has · 0.15초) — 예전: "min-w-0 truncate rounded-lg border border-line bg-white py-1 pr-7 pl-2 font-semibold"
          className="min-w-0 truncate rounded-lg border border-line bg-white py-1 pr-7 pl-2 font-semibold transition-opacity duration-150 group-has-[[data-switching]]/sw:opacity-60"
          onChange={(e) => {
            const el = e.currentTarget
            // 이 화면에 저장하지 않은 내용이 있으면(UnsavedBar) 한 번 멈추고 알림 → 4초 안에 다시 고르면 바꿈
            if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
              el.value = current
              armedUntil.current = Date.now() + 4000
              window.dispatchEvent(new Event('unsaved:switch'))
              return
            }
            // ✏️ 정기 개선 2026-12-21 06:35: 보던 달·주·탭을 같이 보냄 (정해 둔 모양만 · 서버가 다시 확인)
            // 붙일 게 있을 때만 바꿈 — 없으면 원래 칸 값 그대로 보냄 (예전과 같음)
            const kept = keepPeriod(path, window.location.search)
            if (kept && backRef.current) backRef.current.value = path + kept
            el.form?.requestSubmit()
          }}
        >
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.id !== current && join[c.id] ? ` · 관리자 신청 ${join[c.id]}` : ''}
              {c.id !== current && unread[c.id] ? ` · 새 문의 ${unread[c.id]}` : ''}
              {c.id !== current && unsigned[c.id] ? ` · 서명 안 함 ${unsigned[c.id]}` : ''}
              {c.id !== current && waiting[c.id] ? ` · 대기 ${waiting[c.id]}` : ''}
              {c.id !== current && lapsed[c.id] ? ` · 결과 안 알림 ${lapsed[c.id]}` : ''}
              {c.id !== current && events[c.id] ? ` · ${events[c.id]}` : ''}
            </option>
          ))}
        </select>
      </label>
      <noscript>
        <button className="btn-gray btn-sm">바꾸기</button>
      </noscript>
    </form>
  )
}

/** ✏️ 정기 개선 2026-12-03 16:36: 회사 이름 비교용 (주식회사·㈜·(주)·띄어쓰기·대소문자는 빼고) — '테스트'와 '주식회사 테스트'를 같은 이름으로 */
const sameNameKey = (name: string) => companyParts(name).core.replace(/\s+/g, '').toLowerCase()

/** 회사 만들기 (최고 관리자) */
export function CreateCompanyForm({ existing = [] }: { existing?: { id: string; name: string; active: boolean }[] }) {
  const [state, action] = useActionState(createCompany, null)
  // ✏️ 정기 개선 2026-12-03 16:36: 이미 있는 회사와 이름이 같으면 이름 칸 아래 주황 한 줄 + 그 회사 카드로 가는 링크 (막지는 않음 · 버튼은 '그래도 만들기')
  // 같은 회사를 두 번 만들어 공고·근무자 기록이 두 곳으로 갈라지는 실수를 막으려고 · 비교는 이 화면에 이미 보이는 목록으로만 (서버에 묻지 않음)
  const [typed, setTyped] = useState('')
  const key = sameNameKey(typed)
  const dup = key.length >= 2 ? existing.find((c) => sameNameKey(c.name) === key) : undefined
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {/* ✏️ 정기 개선 2026-12-03 16:36: 이름 칸 + 같은 이름 알림 (알림은 칸 이름(label) 밖에 — 읽어 주기에서 칸 이름이 길어지지 않게) */}
        <div>
        <label>
          <span className="label">회사 이름 (상호)</span>
          <input name="company_name" className="input" required placeholder="주식회사 ○○" onInput={(e) => setTyped(e.currentTarget.value)} />
        </label>
          {dup && (
            // 다른 회사로 바뀌면 다시 톡 (0.2초 · 움직임 줄이기면 없음)
            <span key={dup.id} className="mt-1 block animate-pop text-xs font-semibold break-keep text-amber-700 [animation-duration:200ms] motion-reduce:animate-none" data-dup-company={dup.id}>
              <span className="inline-block">같은 이름의 회사가 이미 있어요 ·</span>{' '}
              <a href={`#company-${dup.id}`} className="inline-block underline underline-offset-2">
                {dup.name}
                {dup.active ? '' : ' (사용 중지)'} 보기 ↑
              </a>
            </span>
          )}
        </div>
        <label>
          <span className="label">대표자 (선택)</span>
          <input name="ceo_name" className="input" />
        </label>
        <div>
          <label className="label" htmlFor="new_business_no">
            사업자등록번호 (선택)
          </label>
          <BizNoField id="new_business_no" placeholder="000-00-00000" checkTaken="super" />
        </div>
        <label>
          <span className="label">문의 연락처 (선택)</span>
          <input name="contact_phone" className="input" inputMode="tel" placeholder="010-1234-5678" maxLength={20} onInput={onPhoneInput} />
        </label>
      </div>
      <p className="hint">직인·주소·기본 시급 등은 그 회사로 들어가 ‘회사 설정’에서 채워요. 기본 서류 서식(근로계약서 등)은 자동으로 넣어 드려요.</p>
      <FormMessage state={state} />
      {/* ✏️ 정기 개선 2026-12-03 16:36: 같은 이름이 있으면 '그래도 만들기' (예전: 늘 '회사 만들기') */}
      <SubmitButton className="btn-primary">{dup ? '그래도 만들기' : '회사 만들기'}</SubmitButton>
    </form>
  )
}

/**
 * ✏️ 정기 개선 2026-12-03 16:36: 회사를 만든 뒤 돌아오면 그 회사 카드로 내려가고(가운데) 테두리가 한 번 퍼짐 (0.3초)
 * 움직임 줄이기면 바로 옮기고 테두리 없음 · 카드가 없으면 아무것도 안 함
 */
export function ScrollToNewCompany({ id }: { id: string }) {
  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = document.getElementById(id)
      if (!el) return
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
      if (!still) el.animate([{ boxShadow: '0 0 0 0 rgba(16, 185, 129, 0.45)' }, { boxShadow: '0 0 0 12px rgba(16, 185, 129, 0)' }], { duration: 300, delay: 350, easing: 'ease-out' })
    }, 80)
    return () => clearTimeout(t)
  }, [id])
  return null
}

/** 회사에 관리자 초대 (휴대폰 번호, 처음이면 이름도) */
export function AddAdminForm({ companyId }: { companyId: string }) {
  const [state, action] = useActionState(addCompanyAdmin.bind(null, companyId), null)
  return (
    <form action={action} className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input name="phone" className="input py-2 text-sm" inputMode="tel" placeholder="휴대폰 번호" aria-label="관리자 휴대폰 번호" maxLength={13} onInput={onPhoneInput} required />
        <input name="name" className="input py-2 text-sm" placeholder="이름 (처음 쓰는 번호만)" aria-label="관리자 이름" />
        <select name="role" className="input py-2 text-sm" aria-label="권한" defaultValue="admin">
          <option value="admin">관리자</option>
          <option value="owner">대표 관리자</option>
        </select>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-soft btn-sm">관리자 초대</SubmitButton>
    </form>
  )
}
