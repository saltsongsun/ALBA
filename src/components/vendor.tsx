'use client'

import { useActionState, useRef, useState } from 'react' // ✏️ 정기 개선 2026-11-28 07:36: useRef
import type { ReactNode } from 'react' // ✏️ 정기 개선 2026-12-11 12:35: InvoiceInfo notify
import { createQuoteRequest, recordQuote, remindQuoteVendors, savePayment, saveVendor, submitQuote } from '@/app/actions/vendor' // ✏️ 정기 개선 2026-11-28 13:36: remindQuoteVendors
import { wonReadable } from '@/lib/format'
import { BANKS } from '@/lib/privacy'
import { VENDOR_CATEGORIES, vatTotal } from '@/lib/vendors'
import { onAccountPaste } from './accountPaste'
import BankGuess from './BankGuess' // ✏️ 정기 개선 2026-12-12 01:35
import { onPhoneInput, phoneShown } from './phoneTyping'
import BizNoField from './BizNoField'
import { CopyButton, FormMessage, haptic, keepInputs, SubmitButton } from './ui' // ✏️ 정기 개선 2026-12-11 09:35: CopyButton·haptic (계산서 발행 정보 복사) · 예전: import { FormMessage, keepInputs, SubmitButton } from './ui'
import Link from 'next/link'

type Opt = { id: string; label: string }

/**
 * 금액 + 부가세 포함/별도 (함께 바뀜).
 * 쓰는 대로 '1,500,000원 · 150만 원'(0 자리 실수를 바로 알게) · 부가세 별도면 '부가세 150,000원 더해 합계 1,650,000원',
 * 포함이면 '공급가 1,363,636원 + 부가세 136,364원' (화면 안내만 · 저장하는 값은 그대로)
 */
function AmountWithVat({ defaultValue, label = '금액 (원)', vat = true }: { defaultValue?: number | null; label?: string; vat?: boolean }) {
  const [v, setV] = useState(defaultValue != null ? String(defaultValue) : '')
  const [inc, setInc] = useState(vat)
  const n = Number(v.replace(/[^\d]/g, ''))
  const total = inc ? n : vatTotal({ amount: n, vat_included: false })!
  const supply = Math.round(total / 1.1)
  return (
    <div className="space-y-2.5">
      <label className="block">
        <span className="label">{label}</span>
        <input
          name="amount"
          inputMode="numeric"
          autoComplete="off"
          className="input text-lg font-bold tabular-nums"
          placeholder="예: 1500000"
          value={v}
          onChange={(e) => setV(e.target.value.replace(/[^\d,]/g, ''))}
          required
        />
        {n > 0 && (
          <span className="mt-1 block text-sm font-semibold text-brand-700 tabular-nums" data-amount-read>
            {n.toLocaleString('ko-KR')}원{n >= 10000 && <span className="font-medium text-sub"> · {wonReadable(n)}</span>}
          </span>
        )}
      </label>
      <VatChoice included={inc} onChange={setInc} />
      {n > 0 && (
        // 고를 때마다 한 줄이 톡 (어느 쪽으로 계산했는지 바로 보이게)
        <p key={inc ? 'in' : 'ex'} className="animate-pop text-xs text-sub tabular-nums" data-vat-line={inc ? 'included' : 'excluded'}>
          {inc ? (
            <>
              공급가 {supply.toLocaleString('ko-KR')}원 + 부가세 {(total - supply).toLocaleString('ko-KR')}원
            </>
          ) : (
            <>
              부가세 {(total - n).toLocaleString('ko-KR')}원 더해 합계 <b className="font-bold text-ink">{total.toLocaleString('ko-KR')}원</b>
            </>
          )}
        </p>
      )}
    </div>
  )
}

function VatChoice({ included = true, onChange }: { included?: boolean; onChange?: (included: boolean) => void }) {
  return (
    <div className="flex gap-2 text-sm">
      {(
        [
          ['included', '부가세 포함'],
          ['excluded', '부가세 별도'],
        ] as const
      ).map(([v, label]) => (
        <label key={v} className="flex-1 cursor-pointer">
          <input
            type="radio"
            name="vat"
            value={v}
            defaultChecked={(v === 'included') === included}
            onChange={(e) => e.currentTarget.checked && onChange?.(v === 'included')}
            className="peer sr-only"
          />
          <span className="block rounded-xl bg-white px-3 py-2.5 text-center font-semibold text-sub ring-1 ring-line peer-checked:animate-pop peer-checked:bg-brand-600 peer-checked:text-white peer-checked:ring-brand-600">
            {label}
          </span>
        </label>
      ))}
    </div>
  )
}

/** 외주사 등록·수정 */
/** 이미 등록된 업체 (같은 연락처·사업자등록번호를 쓰는 대로 알려 주려고) */
type ExistingVendor = { id: string; name: string; phone: string | null; business_no: string | null }

export function VendorForm({
  id = null,
  initial,
  existing = [],
}: {
  id?: string | null
  existing?: ExistingVendor[]
  initial?: {
    name: string
    category: string | null
    contact_name: string | null
    phone: string | null
    email: string | null
    business_no: string | null
    bank_name: string | null
    account_masked: string | null
    account_holder: string | null
    memo: string | null
    active: boolean
  }
}) {
  const [state, action] = useActionState(saveVendor.bind(null, id), null)
  // 같은 업체를 두 번 등록하지 않게: 연락처·사업자등록번호를 쓰는 대로 이미 있는 업체를 알려 줌 (저장할 때 서버도 막음)
  const [dup, setDup] = useState<{ v: ExistingVendor; why: string } | null>(null)
  const digits = (v: string | null | undefined) => (v ?? '').replace(/\D/g, '')
  const check = (form: HTMLFormElement) => {
    const phone = digits((form.elements.namedItem('phone') as HTMLInputElement | null)?.value)
    const biz = digits((form.elements.namedItem('business_no') as HTMLInputElement | null)?.value)
    const others = existing.filter((v) => v.id !== id)
    const byPhone = phone.length >= 9 ? others.find((v) => digits(v.phone) === phone) : undefined
    const byBiz = biz.length === 10 ? others.find((v) => digits(v.business_no) === biz) : undefined
    setDup(byPhone ? { v: byPhone, why: '연락처' } : byBiz ? { v: byBiz, why: '사업자등록번호' } : null)
  }
  return (
    <form
      action={action}
      onReset={keepInputs}
      onInput={(e) => {
        const n = (e.target as HTMLInputElement).name
        if (n === 'phone' || n === 'business_no') check(e.currentTarget)
      }}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">상호 *</span>
          <input name="name" className="input" required maxLength={60} defaultValue={initial?.name} placeholder="예: 한빛음향" />
        </label>
        <label>
          <span className="label">분야</span>
          <input name="category" className="input" list="vendor-categories" maxLength={30} defaultValue={initial?.category ?? ''} placeholder="고르거나 직접 입력" />
          <datalist id="vendor-categories">
            {VENDOR_CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label>
          <span className="label">담당자</span>
          <input name="contact_name" className="input" maxLength={30} defaultValue={initial?.contact_name ?? ''} />
        </label>
        <label>
          <span className="label">연락처</span>
          <input name="phone" className="input" inputMode="tel" maxLength={20} defaultValue={phoneShown(initial?.phone)} placeholder="010-0000-0000" onInput={onPhoneInput} />
          {/* 업체 계정과는 휴대폰 번호로만 이어짐 (사업자등록번호로는 아님) */}
          <span className="mt-1 block text-xs text-mute" data-vendor-phone-hint>
            업체가 해피워크에 가입한 휴대폰 번호면 견적 요청이 앱으로도 가요
          </span>
        </label>
        <label>
          <span className="label">이메일</span>
          <input name="email" type="email" className="input" maxLength={100} defaultValue={initial?.email ?? ''} />
        </label>
        <div>
          <label className="label" htmlFor="vendor_business_no">
            사업자등록번호
          </label>
          <BizNoField id="vendor_business_no" defaultValue={initial?.business_no ?? ''} placeholder="000-00-00000" />
        </div>
      </div>
      {dup && (
        <Link href={`/admin/vendors/${dup.v.id}`} className="flex animate-pop items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" data-vendor-dup>
          {/* 두 줄: 무엇이 문제인지 / 어떤 업체인지·왜 (휴대폰에서 잘리지 않게) */}
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block font-semibold">이미 등록된 외주사예요</span>
            <span className="block truncate text-xs">
              {dup.v.name} · {dup.why}가 같아요
            </span>
          </span>
          <span aria-hidden className="shrink-0">›</span>
        </Link>
      )}
      <fieldset className="space-y-2 rounded-xl bg-bg p-3">
        <legend className="label">대금 받을 계좌</legend>
        {initial?.account_masked && (
          <p className="text-sm text-sub">
            지금: {initial.bank_name} {initial.account_masked} · 바꿀 때만 새로 입력하세요.
          </p>
        )}
        <div className="grid grid-cols-[1fr_1.3fr] gap-2">
          <select name="bank_name" className="input" defaultValue={initial?.bank_name ?? ''} data-placeholder /* ✏️ 정기 개선 2026-12-12 01:35: 고르기 전엔 흐린 글자 (globals.css) · 예전: 없음 */>
            <option value="">은행 선택</option>
            {BANKS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <input name="bank_account" className="input" inputMode="numeric" placeholder="계좌번호" autoComplete="off" onPaste={onAccountPaste} />
        </div>
        {/* ✏️ 정기 개선 2026-12-12 01:35: 계좌번호와 은행 칸이 엇갈려 보이면 '○○ 계좌 같아요 · ○○로 바꾸기' (막지는 않음) · 예전: 없음 */}
        <div className="-mt-2">
          <BankGuess />
        </div>
        <input name="account_holder" className="input" maxLength={40} defaultValue={initial?.account_holder ?? ''} placeholder="예금주" />
        {initial?.account_masked && (
          <label className="flex items-center gap-2 text-sm text-sub">
            <input type="checkbox" name="clear_account" className="size-4 accent-brand-600" /> 등록된 계좌 지우기
          </label>
        )}
      </fieldset>
      <textarea name="memo" className="input min-h-20" maxLength={500} defaultValue={initial?.memo ?? ''} placeholder="메모 (주로 맡기는 일, 특이사항 등)" />
      {id && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={initial?.active ?? true} className="size-4 accent-brand-600" /> 거래 중 (끄면 견적 요청 목록에서 빠져요)
        </label>
      )}
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="저장 중…">
        {id ? '저장' : '외주사 등록'}
      </SubmitButton>
    </form>
  )
}

/** ✏️ 정기 개선 2026-11-28 07:36: '지난 요청으로 채우기' 한 칸 — from이 있으면 내 다른 회사 요청 (제목·내용만 · 업체는 이 회사에서 고름) */
export type QuoteReuse = { id: string; title: string; details: string | null; vendorIds: string[]; from?: string }

/** 견적 요청 만들기: 내용·마감일·공고 연결·받을 업체 */
export function QuoteRequestForm({
  vendors,
  jobs,
  jobId = '',
  recent = [], // ✏️ 정기 개선 2026-11-28 07:36
}: {
  vendors: (Opt & { category: string | null })[]
  jobs: Opt[]
  jobId?: string
  recent?: QuoteReuse[]
}) {
  const [state, action] = useActionState(createQuoteRequest, null)
  const [cat, setCat] = useState('')
  const cats = [...new Set(vendors.map((v) => v.category).filter((c): c is string => !!c))]
  // ✏️ 정기 개선 2026-11-28 07:36: 고른 업체 수(누를 때마다 바로) · 지난 요청으로 채운 결과 한 줄
  const formRef = useRef<HTMLFormElement>(null)
  const [picked, setPicked] = useState(0)
  const [reused, setReused] = useState<{ key: number; text: string } | null>(null)
  const countPicked = () => setPicked(formRef.current?.querySelectorAll('input[name="vendor"]:checked').length ?? 0)
  const fill = (r: QuoteReuse) => {
    const f = formRef.current
    if (!f) return
    const ring = (el: HTMLElement | null) => {
      if (!el) return
      el.removeAttribute('data-filled')
      void el.offsetWidth
      el.setAttribute('data-filled', '')
    }
    const t = f.querySelector<HTMLInputElement>('input[name="title"]')
    const d = f.querySelector<HTMLTextAreaElement>('textarea[name="details"]')
    if (t) t.value = r.title
    if (d) d.value = r.details ?? ''
    ring(t)
    ring(d)
    // 이 회사 요청이면 그때 받은 업체(지금 거래 중인 곳)를 더해서 골라 둠 · 이미 고른 업체는 그대로
    let n = 0
    if (!r.from) {
      setCat('')
      f.querySelectorAll<HTMLInputElement>('input[name="vendor"]').forEach((c) => {
        if (r.vendorIds.includes(c.value)) {
          c.checked = true
          n++
        }
      })
    }
    countPicked()
    setReused({ key: Date.now(), text: r.from ? '✓ 채웠어요 · 업체는 이 회사에서 골라 주세요' : n ? `✓ 채웠어요 · 그때 업체 ${n}곳을 골라 뒀어요` : '✓ 채웠어요 · 업체를 골라 주세요' })
  }
  return (
    <form ref={formRef} action={action} onReset={keepInputs} className="space-y-3">
      {/* ✏️ 정기 개선 2026-11-28 07:36: 지난 요청으로 채우기 (이 회사 최근 요청 · 내 다른 회사 요청은 🏢 회사 이름) — 제목·내용만 채우고 날짜·공고는 그대로 */}
      {recent.length > 0 && (
        <div data-quote-reuse className="space-y-1.5">
          <p className="text-xs font-semibold text-mute">지난 요청으로 채우기</p>
          <div className="fade-x flex gap-1.5 overflow-x-auto pb-0.5">
            {recent.map((r) => (
              <button
                key={r.id}
                type="button"
                data-quote-reuse-chip={r.from ? 'other' : 'mine'}
                onClick={() => fill(r)}
                className="inline-flex max-w-[15rem] shrink-0 items-center gap-1 rounded-full bg-bg px-3 py-1.5 text-[13px] font-semibold text-sub transition active:scale-95"
              >
                <span aria-hidden>{r.from ? '🏢' : '↺'}</span>
                {r.from && <span className="shrink-0 text-mute">{r.from} ·</span>}
                <span className="truncate">{r.title}</span>
              </button>
            ))}
          </div>
          {reused && (
            <p key={reused.key} data-quote-reused className="animate-[pop_0.25s_ease-out_both] text-xs font-semibold text-brand-700 motion-reduce:animate-none">
              {reused.text}
            </p>
          )}
        </div>
      )}
      <label className="block">
        <span className="label">요청 제목 *</span>
        <input name="title" className="input" required maxLength={80} placeholder="예: 무대 음향 장비 2일 (11/8~9)" onAnimationEnd={(e) => e.currentTarget.removeAttribute('data-filled')} />
      </label>
      <label className="block">
        <span className="label">요청 내용</span>
        <textarea
          name="details"
          className="input min-h-28"
          maxLength={2000}
          placeholder={'품목·수량·일정·장소·설치/철수 시간 등\n예) 메인 스피커 4조, 무선마이크 6개, 콘솔 1대 / 11/8 07:00 설치, 11/9 19:00 철수'}
          onAnimationEnd={(e) => e.currentTarget.removeAttribute('data-filled')}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">견적 마감일</span>
          <input type="date" name="due_date" className="input" />
        </label>
        <label>
          <span className="label">연결할 공고 (선택)</span>
          <select name="job_id" className="input" defaultValue={jobId}>
            <option value="">공고 없음</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {/* ✏️ 정기 개선 2026-11-28 07:36: 고를 때마다 'n곳 고름'이 바로 바뀜 (짧게 톡) */}
      <fieldset onChange={countPicked}>
        <legend className="label">
          견적 받을 업체 * (여러 곳 고르면 나란히 비교)
          {picked > 0 && (
            <span key={picked} data-quote-picked className="ml-1.5 inline-block animate-[pop_0.25s_ease-out_both] whitespace-nowrap text-brand-700 motion-reduce:animate-none">
              · {picked}곳 고름
            </span>
          )}
        </legend>
        {vendors.length === 0 ? (
          <p className="text-sm text-mute">먼저 ‘업체’ 탭에서 외주사를 등록해 주세요.</p>
        ) : (
          <>
            {cats.length > 1 && (
              <div className="fade-x mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
                {['', ...cats].map((c) => (
                  <button
                    key={c || 'all'}
                    type="button"
                    onClick={() => setCat(c)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${cat === c ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'}`}
                  >
                    {c || '전체'}
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {vendors.map((v) => (
                <label key={v.id} className={cat && v.category !== cat ? 'hidden' : ''}>
                  <input type="checkbox" name="vendor" value={v.id} className="peer sr-only" />
                  {/* ✏️ 정기 개선 2026-11-28 07:36: 누름 반응 + 고르면 ✓ 표시와 짧은 톡 */}
                  <span className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-sub ring-1 ring-line transition peer-checked:animate-[pop_0.25s_ease-out_both] peer-checked:bg-brand-50 peer-checked:text-brand-700 peer-checked:ring-brand-500 peer-checked:before:content-['✓'] peer-focus-visible:ring-2 active:scale-95 motion-reduce:peer-checked:animate-none">
                    {v.label}
                    {v.category && <span className="text-xs font-medium text-mute">{v.category}</span>}
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="만드는 중…">
        견적 요청 만들기
      </SubmitButton>
      <p className="hint">만들면 업체마다 견적 입력 링크가 생겨요. 문자·카톡으로 보내면 업체가 로그인 없이 금액을 적어 보내요.</p>
    </form>
  )
}

/**
 * ✏️ 정기 개선 2026-11-28 13:36: 견적 받는 중 · 아직 안 낸 업체 중 앱에 연결된 곳에 한 번에 다시 알림 (10분 안에 다시 못 보냄)
 * 결과 한 줄이 짧게 톡 (움직임 줄이기면 없음)
 */
export function QuoteRemind({ requestId, linked }: { requestId: string; linked: number }) {
  const [state, action] = useActionState(remindQuoteVendors.bind(null, requestId), null)
  const said = state?.ok ? `✓ ${state.ok}` : (state?.error ?? null)
  return (
    <div data-quote-remind className="space-y-1">
      <form action={action}>
        <SubmitButton className="chip h-8 px-3 text-xs" pendingText="보내는 중…">
          앱 연결 {linked}곳에 다시 알리기
        </SubmitButton>
      </form>
      {said && (
        <p key={said} data-quote-reminded className={`animate-[pop_0.25s_ease-out_both] text-xs font-semibold motion-reduce:animate-none ${said.startsWith('✓') ? 'text-emerald-700' : 'text-amber-700'}`}>
          {said}
        </p>
      )}
    </div>
  )
}

/** 관리자가 전화·메일로 받은 견적 기록 */
export function RecordQuoteForm({ quoteId, amount, vat = true, note }: { quoteId: string; amount: number | null; vat?: boolean; note: string | null }) {
  const [state, action] = useActionState(recordQuote.bind(null, quoteId), null)
  return (
    <form action={action} onReset={keepInputs} className="space-y-2.5">
      <AmountWithVat defaultValue={amount} label="견적 금액 (원)" vat={vat} />
      <input name="note" className="input text-sm" maxLength={1000} defaultValue={note ?? ''} placeholder="메모 (예: 전화로 받음, 설치비 포함)" />
      <FormMessage state={state} />
      <SubmitButton className="btn-soft btn-sm w-full" pendingText="저장 중…">
        받은 견적 기록
      </SubmitButton>
    </form>
  )
}

/** 외주 대금 지급 건 등록·수정 */
export function PaymentForm({
  id = null,
  vendors,
  jobs,
  initial,
}: {
  id?: string | null
  vendors: Opt[]
  jobs: Opt[]
  initial?: { vendor_id: string; job_id: string | null; title: string; amount: number; vat_included: boolean; due_date: string | null; memo: string | null }
}) {
  const [state, action] = useActionState(savePayment.bind(null, id), null)
  return (
    <form action={action} onReset={keepInputs} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">외주사 *</span>
          <select name="vendor_id" className="input" required defaultValue={initial?.vendor_id ?? ''}>
            <option value="" disabled>
              고르기
            </option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">공고 (행사별 비용 합계에 들어감)</span>
          <select name="job_id" className="input" defaultValue={initial?.job_id ?? ''}>
            <option value="">공고 없음</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="label">내용 *</span>
        <input name="title" className="input" required maxLength={80} defaultValue={initial?.title} placeholder="예: 무대 음향 장비 임차" />
      </label>
      <AmountWithVat defaultValue={initial?.amount} vat={initial?.vat_included ?? true} />
      <label className="block">
        <span className="label">지급 예정일</span>
        <input type="date" name="due_date" className="input" defaultValue={initial?.due_date ?? ''} />
      </label>
      <input name="memo" className="input text-sm" maxLength={500} defaultValue={initial?.memo ?? ''} placeholder="메모 (선택)" />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="저장 중…">
        {id ? '저장' : '지급 건 등록'}
      </SubmitButton>
    </form>
  )
}

/** 업체가 링크에서 견적을 냄 (로그인 없음) */
export function QuoteSubmitForm({ token, amount, vat = true, note }: { token: string; amount: number | null; vat?: boolean; note: string | null }) {
  const [state, action] = useActionState(submitQuote.bind(null, token), null)
  return (
    <form action={action} onReset={keepInputs} className="space-y-3">
      {/* 봇 함정 (사람은 보이지 않음) */}
      <div aria-hidden className="sr-only">
        <label>
          웹사이트
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <AmountWithVat defaultValue={amount} label="견적 금액 (원) *" vat={vat} />
      <label className="block">
        <span className="label">내용·조건 (선택)</span>
        <textarea name="note" className="input min-h-24" maxLength={1000} defaultValue={note ?? ''} placeholder="포함 품목, 설치·철수, 결제 조건, 견적서 파일 링크 등" />
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3.5 text-base" pendingText="보내는 중…">
        {amount != null ? '견적 다시 보내기' : '견적 보내기'}
      </SubmitButton>
    </form>
  )
}

/**
 * ✏️ 정기 개선 2026-12-11 09:35: 견적 링크(업체 화면) — 세금계산서 발행 정보
 * 선정된 견적의 대금 건이 있고 회사가 아직 계산서를 못 받았을 때만 (견적을 요청한 회사의 정보만 · 다른 회사 것은 없음)
 * 업체가 상호·사업자번호를 따로 묻지 않고 바로 발행하게: 줄을 누르면 그 값만 복사 (사업자번호는 숫자만)
 * 복사한 줄은 0.2초 초록 바탕 + '✓ 복사' 톡 (움직임 줄이기면 바탕만) · '전체 복사'로 한 번에
 */
// ✏️ 정기 개선 2026-12-11 12:35: notify — 이 업체 계정으로 로그인해 열었을 때 맨 아래 '발행했으면 담당자에게 알리기' (서버에서 만들어 넘김)
//   id='invoice-info' — 업체 '견적·대금'의 '🧾 발행 정보'로 오면 이 카드로 내려와 테두리가 한 번 (HashFocus · 0.3초 · 움직임 줄이기면 없음)
//   예전: export function InvoiceInfo({ rows, ask }: { rows: { label: string; value: string; copy?: string }[]; ask?: string }) {
export function InvoiceInfo({ rows, ask, notify }: { rows: { label: string; value: string; copy?: string }[]; ask?: string; notify?: ReactNode }) {
  const [hit, setHit] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    haptic(10)
    setHit(key)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHit(null), 1600)
  }
  return (
    <section
      id="invoice-info"
      className="card scroll-mt-4 animate-[rise_0.25s_var(--ease-spring)_both] space-y-2.5 motion-reduce:animate-none data-[hash-focus]:animate-[flash-ring_0.3s_ease-out_0.3s_1] motion-reduce:data-[hash-focus]:animate-none"
      data-invoice-info
    >
      {/* ✏️ 정기 개선 2026-12-11 12:35: id·scroll-mt·data-[hash-focus] 테두리 추가 · 예전: <section className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-2.5 motion-reduce:animate-none" data-invoice-info> */}
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate font-bold">🧾 세금계산서 발행 정보</h2>
        <CopyButton text={rows.map((r) => `${r.label} ${r.value}`).join('\n')} label="전체 복사" className="chip shrink-0" />
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line">
        {rows.map((r) => {
          const on = hit === r.label
          return (
            <li key={r.label}>
              <button
                type="button"
                onClick={() => copy(r.label, r.copy ?? r.value)}
                className={`flex w-full items-center gap-3 px-3.5 py-2 text-left transition-colors duration-200 active:bg-bg motion-reduce:transition-none ${on ? 'bg-emerald-50' : 'bg-white'}`}
                data-invoice-row={r.label}
                data-copied={on || undefined}
                aria-label={`${r.label} ${r.value} 복사`}
              >
                {/* 이름은 위 작은 글씨 · 값은 아래 굵게 (360px에서 '사업자등록번호'가 두 줄로 안 갈라지게) */}
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-mute">{r.label}</span>
                  <span className="block text-[15px] font-semibold break-keep tabular-nums">{r.value}</span>
                </span>
                {on ? (
                  <span className="shrink-0 animate-[pop_0.2s_var(--ease-spring)_both] text-xs font-semibold text-emerald-700 motion-reduce:animate-none">✓ 복사</span>
                ) : (
                  <span aria-hidden className="shrink-0 text-xs text-mute">
                    복사
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {ask && <p className="text-xs text-mute">{ask}</p>}
      {notify /* ✏️ 정기 개선 2026-12-11 12:35 */}
    </section>
  )
}
