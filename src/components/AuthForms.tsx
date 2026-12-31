'use client'

import AccountDigits from './AccountDigits'
import BankGuess from './BankGuess' // ✏️ 정기 개선 2026-12-12 01:35
import HolderHint from './HolderHint'
import AddrHint from './AddrHint' // ✏️ 정기 개선 2026-12-30 13:35: 주소에 번지가 없으면 한 줄 (새 파일)
import BizNoField from './BizNoField'
import PinDots from './PinDots'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useRef, useState } from 'react'
import { login, setupAdmin, signup } from '@/app/actions/auth'
import { addWorkerIdentity } from '@/app/actions/worker'
import { signupCompany } from '@/app/actions/company'
import { joinCodeCompany, requestJoin } from '@/app/actions/team'
// ✏️ 정기 개선 2026-12-03 19:36: 회사 코드 미리보기 '이미 관리자예요'에 짧은 회사 이름
import { companyParts } from './CompanyMark'
import OwnCompanySwitch, { OwnSwitchForm } from './OwnCompanySwitch' // ✏️ 정기 개선 2026-12-13 07:35: 회사로 시작하기 — 이미 맡은 회사면 그 회사로 가기 (새 부품)
import { BANKS, PRIVACY_ITEMS, RRN_NOTICE, THIRD_PARTY_ITEMS, THIRD_PARTY_ITEMS_VENDOR } from '@/lib/privacy'
import { PhotoField } from './PhotoUpload'
import { FormMessage, keepInputs, SubmitButton } from './ui'
import CareerEditor from './CareerEditor'
import SignupProgress from './SignupProgress'
import { MEMBER_TYPES, SPECIALTIES } from '@/lib/members'
import { parseRrn, weakPin } from '@/lib/validate'
import { ageOn, kstDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-10 03:35: 주민번호로 읽은 생년월일이 오늘보다 뒤인지 · 만 나이 (예전: 없음)
import { onAccountPaste } from './accountPaste'
import { phoneFmt } from '@/lib/format'
import { fromIntl } from './phoneTyping' // ✏️ 정기 개선 2026-12-30 08:35: +82 번호를 010-…으로 (새로 추가)
import FormDraft from './FormDraft' // ✏️ 정기 개선 2026-12-25 06:35: 가입 중 적던 내용 이어 쓰기 (새로 추가)
import EnterNext from './EnterNext' // ✏️ 정기 개선 2026-12-31 10:35: 키보드 '다음'(Enter)으로 다음 칸 (새로 추가)
import type { MemberType } from '@/lib/types'

const digitsOnly = (e: React.FormEvent<HTMLInputElement>) => {
  const el = e.currentTarget
  el.value = el.value.replace(/\D/g, '')
}

/** 숫자만 남기고, 칸을 다 채우면 data-next 칸으로 넘어감 (주민번호 앞→뒤, 비밀번호→확인) */
const digitsThenNext = (e: React.FormEvent<HTMLInputElement>) => {
  digitsOnly(e)
  const el = e.currentTarget
  if (el.dataset.next && el.value.length === el.maxLength) (el.form?.elements.namedItem(el.dataset.next) as HTMLElement | null)?.focus()
}

/** 휴대폰 번호를 010-1234-5678 꼴로 (끝에서 입력할 때만 바꿔 커서가 튀지 않게) */
const formatPhone = (e: React.FormEvent<HTMLInputElement>) => {
  const el = e.currentTarget
  // ✏️ 정기 개선 2026-12-30 08:35: 자동 완성·붙여넣기로 '+82 10-1234-5678'이 들어오면 커서 자리와 상관없이 010-…으로
  //   (예전: 숫자만 남겨 '821-0123-4567'처럼 틀린 번호가 됨 → 로그인·가입에서 '번호 확인' 오류)
  const intl = fromIntl(el.value)
  const d = (intl ?? el.value).replace(/\D/g, '').slice(0, 11)
  if (!intl && el.selectionStart !== el.value.length) return
  el.value = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`
}

const isMobile = (v: string) => /^01\d{9}$/.test(v.replace(/\D/g, ''))

/**
 * 휴대폰 번호 칸 (로그인·가입 화면 공용): 010-1234-5678로 끊어 주고,
 * 11자리를 다 치면 칸 안 오른쪽에 ✓가 톡 뜨고 다음 칸(next · 보통 비밀번호)으로 바로 (한 번 덜 누르게).
 * 가운데를 고치는 중이거나 다음 칸을 이미 채웠으면 커서는 그대로
 */
function PhoneField({ inputRef, next = 'pin' }: { inputRef?: React.Ref<HTMLInputElement>; next?: string }) {
  const [ok, setOk] = useState(false)
  // ✏️ 정기 개선 2026-12-30 08:35: +82로 들어온 번호를 010-…으로 바꿨으면 칸 아래 한 줄 (다시 고치면 사라짐) — 예전: 없음
  const [intl, setIntl] = useState(false)
  return (
    <>
      <div className="relative">
        <input
          ref={inputRef}
          id="phone"
          name="phone"
          className="input pr-11"
          inputMode="tel"
          autoComplete="tel"
          placeholder="010-1234-5678"
          // ✏️ 정기 개선 2026-12-30 08:35: '+82 10-1234-5678'·'+82 (0)10-1234-5678'도 잘리지 않고 다 들어오게 13 → 20 (바뀐 뒤 칸에는 13자 010-…만 남음)
          maxLength={20}
          onInput={(e) => {
            setIntl(!!fromIntl(e.currentTarget.value)) // ✏️ 정기 개선 2026-12-30 08:35
            formatPhone(e)
            const el = e.currentTarget
            const good = isMobile(el.value)
            setOk(good)
            const nx = el.form?.elements.namedItem(next)
            if (good && el.selectionStart === el.value.length && nx instanceof HTMLInputElement && !nx.value) nx.focus()
          }}
          data-phone-ok={ok ? '' : undefined}
          required
        />
        {ok && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center" data-phone-check>
            <svg viewBox="0 0 24 24" className="size-5 animate-[pop_0.25s_var(--ease-spring)_both] text-emerald-600" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
        )}
      </div>
      {/* ✏️ 정기 개선 2026-12-30 08:35: 바꾼 걸 알려 줌 (톡 0.2초 · 움직임 줄이기면 그냥 보임) — 예전: 없음 */}
      {intl && (
        <p className="mt-1.5 animate-[pop_0.2s_var(--ease-spring)_both] text-sm font-medium text-emerald-700 motion-reduce:animate-none" role="status" data-phone-intl>
          ✓ +82 번호를 010으로 바꿨어요
        </p>
      )}
    </>
  )
}

/** 봇 함정 칸: 사람에게는 안 보이고, 자동 입력 봇만 채움 (채워지면 서버가 거절) */
function Honeypot() {
  return (
    <div aria-hidden className="sr-only">
      <label>
        웹사이트
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  )
}

/** 비밀번호 보기·숨기기 (같은 폼의 비밀번호 칸을 함께). 6자리를 잘못 눌렀는지 확인하게 */
function PinReveal({ names }: { names: string[] }) {
  const [shown, setShown] = useState(false)
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.form
    const next = !shown
    for (const n of names) {
      const el = form?.elements.namedItem(n)
      if (el instanceof HTMLInputElement) el.type = next ? 'text' : 'password'
    }
    setShown(next)
  }
  return (
    <button type="button" onClick={toggle} aria-pressed={shown} className="mt-1.5 text-xs font-semibold text-sub">
      {shown ? '🙈 비밀번호 숨기기' : '👁 비밀번호 보기'}
    </button>
  )
}

/** 가입하다 '이미 가입된 번호'가 나오면 그 번호를 로그인 화면으로 넘김 (주소에 번호를 남기지 않게 이 탭 저장소로) */
const LOGIN_PHONE_KEY = 'login-phone'

/** 가입 화면: 이미 가입된 휴대폰 번호면 그 번호가 채워진 로그인 화면으로 (다시 입력하지 않게) */
function LoginWithPhone({ next }: { next: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className="btn-primary w-full animate-pop py-3.5 text-base"
      onClick={(e) => {
        const phone = (e.currentTarget.form?.elements.namedItem('phone') as HTMLInputElement | null)?.value ?? ''
        try {
          sessionStorage.setItem(LOGIN_PHONE_KEY, phone)
        } catch {}
        router.push(`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`)
      }}
    >
      이 번호로 로그인하기 →
    </button>
  )
}

/** 비밀번호 칸 옆 점 6개: 친 자리만큼 하나씩 참 (톡) · 6자리면 초록 (로그인·가입 같은 모양) */

export function LoginForm({ next, helps = [] }: { next: string; helps?: { name: string; phone: string }[] }) {
  const [state, action] = useActionState(login, null)
  // 비밀번호가 틀렸거나 잠겼을 때: 바로 아래에 '잊었다면 이렇게' (이용 기록: 틀린 뒤 같은 번호로 여러 번 다시 시도)
  const forgot = !!state?.error && /비밀번호가 맞지 않|잠/.test(state.error)
  const phoneRef = useRef<HTMLInputElement>(null)
  const pinRef = useRef<HTMLInputElement>(null)
  const [filled, setFilled] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  // 비밀번호 몇 자리 쳤는지 (칸 옆 점 6개가 하나씩 참) · 6자리가 안 된 채 누르면 보내지 않고 그 자리에서 알려 줌
  // (모자란 번호로 보내면 '틀림'으로 세어져 잠길 수 있음 — 로그인 처리 자체는 그대로)
  const [pinLen, setPinLen] = useState(0)
  const [short, setShort] = useState<number | null>(null)
  // ✏️ 정기 개선 2026-12-08 11:35: 비밀번호가 틀렸다는 답이 오면 비밀번호 칸을 비우고 커서를 둠 + 칸 0.25초 흔들림·빨간 테두리(다시 칠 때까지)
  //   틀린 6자리가 남아 있으면 칸이 꽉 차서(최대 6자리) 하나씩 지워야 다시 칠 수 있었음 · 명단 잠금 화면과 같은 방식 · 번호 칸은 그대로
  //   로그인 처리(서버)·잠금 규칙은 그대로 · 잠긴 경우(‘잠겼습니다’)는 다시 쳐도 소용없어서 그대로 둠 · 움직임 줄이기면 흔들림 없음
  //   예전: 틀려도 비밀번호 칸에 친 숫자가 그대로 남음 (keepInputs)
  const [bad, setBad] = useState(false)
  const wrongPin = !!state?.error && /맞지 않/.test(state.error)
  // ✏️ 정기 개선 2026-12-31 22:35 (새로 추가 · 예전: 없음): 비밀번호 6자리를 손으로 다 치면(또는 붙여 넣으면) 0.6초 뒤 저절로 로그인
  //   휴대폰 한 손으로 '로그인' 버튼까지 다시 손을 옮기지 않게 · 번호 칸이 휴대폰 번호 모양(01…, 10~11자리)일 때만
  //   0.6초 안에 지우면 멈춤(잘못 친 마지막 자리 고칠 틈) · 버튼으로 먼저 보내면 타이머는 멈춤(두 번 안 보냄)
  //   저장된 비밀번호 자동 채우기·잠긴 상태에서는 저절로 보내지 않음 · 로그인 처리(서버)·잠금 규칙은 그대로
  //   '6자리를 다 쳤어요 · 바로 로그인해요' 한 줄 0.2초 톡 + 0.6초 동안 줄어드는 밑줄 · 움직임 줄이기면 톡·밑줄 없이 글자만
  const [auto, setAuto] = useState(false)
  const autoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const locked = !!state?.error && /잠겼|너무 많/.test(state.error)
  useEffect(() => () => clearTimeout(autoTimer.current), [])
  useEffect(() => {
    const el = pinRef.current
    if (!wrongPin || !el) return
    el.value = ''
    setPinLen(0)
    setShort(null)
    setBad(true)
    el.focus()
  }, [state, wrongPin])
  useEffect(() => {
    const form = formRef.current
    if (!form) return
    const onSubmit = (e: SubmitEvent) => {
      // ✏️ 정기 개선 2026-12-31 22:35: 보내는 순간 저절로 로그인 타이머는 멈춤 (버튼으로 먼저 보냈을 때 두 번 안 보내게)
      clearTimeout(autoTimer.current)
      setAuto(false)
      const n = (pinRef.current?.value ?? '').replace(/\D/g, '').length
      if (n > 0 && n < 6) {
        e.preventDefault()
        setShort(n)
        pinRef.current?.focus()
      }
    }
    form.addEventListener('submit', onSubmit)
    return () => form.removeEventListener('submit', onSubmit)
  }, [])
  // 가입 화면에서 넘어온 번호를 채우고 비밀번호 칸으로
  useEffect(() => {
    let phone: string | null = null
    try {
      phone = sessionStorage.getItem(LOGIN_PHONE_KEY)
      sessionStorage.removeItem(LOGIN_PHONE_KEY)
    } catch {}
    if (!phone || !phoneRef.current) return
    phoneRef.current.value = phone
    // 칸의 ✓도 같이 (입력한 것처럼 알림)
    phoneRef.current.dispatchEvent(new Event('input', { bubbles: true }))
    setFilled(true)
    pinRef.current?.focus()
  }, [])
  return (
    <form ref={formRef} action={action} onReset={keepInputs} className="space-y-4">
      <Honeypot />
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="phone">
          휴대폰 번호
        </label>
        {/* 11자리를 다 치면 오른쪽에 ✓가 톡 뜨고 비밀번호 칸으로 넘어감 (한 번 덜 누르게) */}
        <PhoneField inputRef={phoneRef} />
        {filled && <p className="mt-1.5 text-sm font-medium text-emerald-700">✓ 가입된 번호를 채웠어요</p>}
      </div>
      <div>
        <div className="flex items-center justify-between gap-2">
          <label className="label" htmlFor="pin">
            비밀번호 (숫자 6자리)
          </label>
          <PinDots n={pinLen} />
        </div>
        <input
          ref={pinRef}
          id="pin"
          name="pin"
          type="password"
          className={`input tracking-[0.3em] ${bad ? 'animate-shake ring-2 ring-rose-300 [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
          data-pin-wrong={bad ? '1' : undefined}
          inputMode="numeric"
          maxLength={6}
          autoComplete="current-password"
          onInput={(e) => {
            digitsOnly(e)
            setPinLen(e.currentTarget.value.length)
            setShort(null)
            setBad(false)
            // ✏️ 정기 개선 2026-12-31 22:35: 6자리를 직접 쳤거나 붙여 넣었고 번호 칸이 휴대폰 번호 모양이면 0.6초 뒤 저절로 로그인 (지우면 멈춤)
            //   손으로 칠 땐 5→6자리 한 글자씩일 때만 (한꺼번에 채워지는 자동 입력은 빼고) · 붙여 넣기는 바로
            const typed = (e.nativeEvent as InputEvent).inputType
            const ph = (phoneRef.current?.value ?? '').replace(/\D/g, '')
            clearTimeout(autoTimer.current)
            if (e.currentTarget.value.length === 6 && ((typed === 'insertText' && pinLen === 5) || typed === 'insertFromPaste') && /^01\d{8,9}$/.test(ph) && !locked) {
              setAuto(true)
              autoTimer.current = setTimeout(() => {
                setAuto(false)
                formRef.current?.requestSubmit()
              }, 600)
            } else setAuto(false)
          }}
          aria-describedby={short ? 'pin-short' : undefined}
          required
        />
        {short !== null && (
          <p id="pin-short" role="alert" className="mt-1.5 animate-pop text-sm font-semibold text-amber-700" data-pin-short>
            비밀번호는 숫자 6자리예요 · 지금 {short}자리
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-31 22:35 (새로 추가): 6자리를 다 치면 0.6초 동안 '바로 로그인해요' + 줄어드는 밑줄 (지우면 사라짐) */}
        {auto && (
          <p
            role="status"
            data-pin-auto
            className="relative mt-1.5 w-fit animate-pop overflow-hidden pb-1 text-sm font-semibold text-brand-600 [animation-duration:200ms] motion-reduce:animate-none"
          >
            6자리를 다 쳤어요 · 바로 로그인해요
            <span
              aria-hidden
              data-pin-auto-bar
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left animate-grow rounded-full bg-current opacity-50 [animation-direction:reverse] [animation-duration:600ms] [animation-timing-function:linear] motion-reduce:hidden"
            />
          </p>
        )}
        <PinReveal names={['pin']} />
      </div>
      <FormMessage state={state} />
      {forgot && (
        <div className="animate-pop space-y-1.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" data-login-forgot>
          <p className="font-bold">비밀번호가 기억나지 않나요?</p>
          <p>일한 회사 담당자에게 ‘비밀번호 초기화’를 요청하면 임시 비밀번호(숫자 6자리)를 알려 줘요.</p>
          {/* 공고·회사 링크로 왔으면 그 회사 담당자 먼저, 그다음 고객센터 */}
          {helps.map((h) => (
            <a key={h.phone} href={`tel:${h.phone}`} className="flex items-center gap-1 font-bold text-amber-900 underline-offset-2 hover:underline">
              <span className="min-w-0 truncate">{h.name}</span>{' '}
              <span className="shrink-0 whitespace-nowrap">{phoneFmt(h.phone)} 전화하기</span>
            </a>
          ))}
        </div>
      )}
      <SubmitButton className="btn-primary w-full py-3.5 text-base">로그인</SubmitButton>
      <p className="text-center text-sm text-mute">
        처음이신가요?{' '}
        <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-600">
          1분 만에 가입하기
        </Link>
      </p>
    </form>
  )
}

/** 가입 유형 고르기: 아르바이트 / 전문가 / 외주 업체 (고르면 그 유형의 가입 화면으로) */
export function SignupTypePicker({ next }: { next: string }) {
  const q = next ? `&next=${encodeURIComponent(next)}` : ''
  return (
    <div className="stagger space-y-3">
      {(['worker', 'expert', 'vendor'] as const).map((t) => {
        const m = MEMBER_TYPES[t]
        return (
          <Link
            key={t}
            href={`/signup?type=${t}${q}`}
            data-mode={t === 'worker' ? undefined : 'pro'}
            className={`card-link flex items-center gap-4 p-5 ${t === 'worker' ? '' : 'ring-1 ring-brand-100'}`}
          >
            <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-3xl">
              {m.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-extrabold">{m.label}</span>
              {/* 두 줄로 짧게: 누가 고르는지 / 앱으로 하는 일 (긴 설명이 세 줄로 접히던 것) */}
              <span className="mt-0.5 block text-sm text-ink" data-pick-who>
                {m.pick[0]}
              </span>
              <span className="block text-sm text-sub" data-pick-what>
                {m.pick[1]}
              </span>
            </span>
            <span aria-hidden className="shrink-0 text-xl font-bold text-brand-600">
              ›
            </span>
          </Link>
        )
      })}
      {/* 사람을 뽑는 회사는 회사로 가입, 회사 직원은 회사 코드로 관리자 가입 */}
      <div className="space-y-1.5 pt-2 text-center text-sm font-semibold text-sub">
        <Link href="/start" className="block">
          🏢 사람을 뽑는 회사인가요? <span className="text-brand-600">회사로 시작하기 →</span>
        </Link>
        <Link href="/start?tab=join" className="block">
          🧑‍💼 회사 코드가 있나요? <span className="text-brand-600">관리자로 가입 →</span>
        </Link>
      </div>
    </div>
  )
}

/** 전문 분야 고르기 (여러 개) → hidden specialty에 쉼표로 */
function SpecialtyPicker() {
  const [picked, setPicked] = useState<string[]>([])
  return (
    <div>
      <span className="label">전문 분야 (여러 개 고를 수 있어요)</span>
      <div className="flex flex-wrap gap-1.5">
        {SPECIALTIES.map((sp) => {
          const on = picked.includes(sp)
          return (
            <button
              key={sp}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked((p) => (on ? p.filter((x) => x !== sp) : [...p, sp]))}
              className={on ? 'chip-primary' : 'chip'}
            >
              {sp}
            </button>
          )
        })}
      </div>
      <input type="hidden" name="specialty" value={picked.join(',')} />
    </div>
  )
}

const PERSON_REQUIRED: [string, string][] = [
  ['photo', '사진'],
  ['name', '이름'],
  ['rrn2', '주민번호'],
  ['phone', '휴대폰'],
  ['pin2', '비밀번호'],
  ['agree_privacy', '개인정보 동의'],
  ['agree_third', '제3자 제공 동의'],
  ['agree_rrn', '주민번호 동의'],
]
const VENDOR_REQUIRED: [string, string][] = [
  ['biz_name', '상호'],
  ['biz_no', '사업자번호'],
  ['name', '담당자'],
  ['phone', '휴대폰'],
  ['pin2', '비밀번호'],
  ['agree_privacy', '개인정보 동의'],
  ['agree_third', '제3자 제공 동의'],
]

/** 얼굴 사진 칸이 있는 가입 폼: 사진 없이 제출하면 서버로 보내지 않고 사진 칸으로 (칸이 화면 위쪽이라 아래 오류 문구로는 찾기 어려움) */
const needPhotoFirst = (e: React.FormEvent<HTMLFormElement>) => {
  const field = e.currentTarget.querySelector('[data-photo-field]')
  const photo = e.currentTarget.elements.namedItem('photo')
  if (!field || !(photo instanceof HTMLInputElement) || photo.value) return
  e.preventDefault()
  field.dispatchEvent(new Event('need-photo'))
}

/** 생년월일 후보 (주민번호 앞자리 + 뒷자리 첫 숫자로 세기 · 뒷자리가 아직 없으면 1900·2000년대 둘 다) */
function birthCandidates(rrn1: string, rrn2: string): string[] {
  if (!/^\d{6}$/.test(rrn1)) return []
  const yy = rrn1.slice(0, 2)
  const md = `${rrn1.slice(2, 4)}-${rrn1.slice(4, 6)}`
  const g = Number(rrn2[0])
  if ([1, 2, 5, 6].includes(g)) return [`19${yy}-${md}`]
  if ([3, 4, 7, 8].includes(g)) return [`20${yy}-${md}`]
  return [`19${yy}-${md}`, `20${yy}-${md}`]
}

// ✏️ 정기 개선 2026-12-10 03:35: sub(틀렸을 때 고치는 법 한 줄) · warn(맞지만 다시 볼 만한 것) · age(만 나이) 더함 — 예전: { ok, text, at }만
type RrnHint = { ok: boolean; text: string; at?: 'rrn1' | 'rrn2'; sub?: string; warn?: string; age?: number }

/** 날짜로 맞는지 (YYMMDD + 세기) */
function realDate(yymmdd: string, century: number): boolean {
  const y = century + Number(yymmdd.slice(0, 2))
  const m = Number(yymmdd.slice(2, 4))
  const d = Number(yymmdd.slice(4, 6))
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

/**
 * 주민번호 칸을 쓰는 동안 바로 확인 (done: 다 쓴 뒤 — 칸을 벗어났거나 가입을 누름)
 * 서버도 같은 규칙(parseRrn)으로 한 번 더 막음
 */
function rrnHint(r1: string, r2: string, done: boolean): RrnHint | null {
  const front = { ok: false, text: '앞 6자리는 생년월일이에요 (예: 990315)', at: 'rrn1' as const }
  if (r1.length < 6) return done ? { ok: false, text: '앞자리 생년월일 6자리를 넣어 주세요', at: 'rrn1' } : null
  const g = r2 ? Number(r2[0]) : 0
  if (r2 && ![1, 2, 3, 4, 5, 6, 7, 8].includes(g)) return { ok: false, text: '뒷자리 첫 숫자는 1~8 중 하나예요. 다시 확인해 주세요', at: 'rrn2' }
  const centuries = !g ? [1900, 2000] : [1, 2, 5, 6].includes(g) ? [1900] : [2000]
  if (!centuries.some((c) => realDate(r1, c))) return front
  if (r2.length < 7) return done ? { ok: false, text: '뒷자리 7자리를 모두 넣어 주세요', at: 'rrn2' } : null
  const p = parseRrn(r1 + r2)
  if (!p) return { ok: false, text: '주민등록번호를 다시 확인해 주세요', at: 'rrn1' }
  const [y, m, d] = p.birthDate.split('-').map(Number)
  // ✏️ 정기 개선 2026-12-10 03:35: 뒷자리 첫 숫자를 잘못 넣어 세기가 바뀐 경우를 바로 알려 줌 (예전: 날짜로 맞으면 늘 ✓)
  //   · 오늘보다 뒤(예: 1999년생이 3을 넣어 2099년) → 틀림 (가입 전에 그 칸으로 · 서버 규칙은 그대로)
  //   · 만 90세 이상인데 2000년대로 읽으면 말이 되는 경우(예: 2005년생이 1을 넣어 1905년) → ✓는 두고 한 줄 더 (막지 않음)
  const today = kstDate()
  const foreign = g >= 5
  if (p.birthDate > today)
    return { ok: false, text: `${y}년생으로 읽혀요 · 오늘보다 뒤예요`, sub: `1900년대생이면 뒷자리 첫 숫자가 ${foreign ? '5·6' : '1·2'}예요`, at: 'rrn2' }
  const age = ageOn(p.birthDate, today)
  const alt = `20${r1.slice(0, 2)}-${r1.slice(2, 4)}-${r1.slice(4, 6)}`
  const warn = age >= 90 && [1, 2, 5, 6].includes(g) && alt <= today ? `만 ${age}세가 맞나요? 2000년대생이면 뒷자리 첫 숫자가 ${foreign ? '7·8' : '3·4'}예요` : undefined
  return { ok: true, text: `${y}년 ${m}월 ${d}일생`, warn, age }
}

/**
 * 주민등록번호 앞·뒤 칸 (아르바이트·전문가 가입).
 * 틀린 곳을 '가입하기' 전에 그 칸 아래에서 바로 알려 주고, 그래도 틀린 채 누르면 서버로 보내지 않고 그 칸으로
 * (인사이트: '주민등록번호 13자리를 정확히 입력해 주세요'를 가입을 누른 뒤에야 보고 같은 칸을 여러 번 누름)
 */
// ✏️ 정기 개선 2026-12-10 03:35: minor — 아르바이트(근로자)로 일할 사람이면 만 18세 미만일 때 필요한 서류를 미리 한 줄 (예전: 없음 · 전문가·업체 가입은 안 보임)
function RrnFields({ note, minor = false }: { note: string; minor?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [hint, setHint] = useState<RrnHint | null>(null)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const input = (n: 'rrn1' | 'rrn2') => form.elements.namedItem(n) as HTMLInputElement | null
    const digits = (n: 'rrn1' | 'rrn2') => (input(n)?.value ?? '').replace(/\D/g, '')
    let done = false
    const check = () => setHint(rrnHint(digits('rrn1'), digits('rrn2'), done))
    const onInput = (e: Event) => {
      const name = (e.target as HTMLInputElement | null)?.name
      if (name === 'rrn1' || name === 'rrn2') check()
    }
    const onLeave = (e: FocusEvent) => {
      const from = (e.target as HTMLInputElement | null)?.name
      const to = (e.relatedTarget as HTMLInputElement | null)?.name
      // 앞칸 → 뒷칸으로 옮겨 가는 건 아직 쓰는 중
      if ((from === 'rrn1' || from === 'rrn2') && to !== 'rrn1' && to !== 'rrn2') {
        done = true
        check()
      }
    }
    const onSubmit = (e: SubmitEvent) => {
      // 얼굴 사진이 없으면 사진 칸(위쪽)부터 — 그 안내는 사진 칸이 함
      const photo = form.elements.namedItem('photo')
      if (photo instanceof HTMLInputElement && !photo.value && form.querySelector('[data-photo-field]')) return
      done = true
      const h = rrnHint(digits('rrn1'), digits('rrn2'), true)
      setHint(h)
      if (!h || h.ok) return
      e.preventDefault()
      const el = input(h.at ?? 'rrn1')
      el?.focus({ preventScroll: true })
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      el?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
      // ✏️ 정기 개선 2026-12-10 03:35: 틀린 칸을 좌우로 0.25초 살짝 흔들어 어디인지 바로 보이게 (움직임 줄이기면 없음 · 예전: 테두리만)
      if (!still) el?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 250, delay: 150, easing: 'ease-out' })
    }
    form.addEventListener('input', onInput)
    form.addEventListener('focusout', onLeave)
    form.addEventListener('submit', onSubmit)
    return () => {
      form.removeEventListener('input', onInput)
      form.removeEventListener('focusout', onLeave)
      form.removeEventListener('submit', onSubmit)
    }
  }, [])
  const bad = (n: 'rrn1' | 'rrn2') => (hint && !hint.ok && hint.at === n ? 'border-amber-400 ring-2 ring-amber-200' : '')
  return (
    <div ref={ref}>
      <label className="label" htmlFor="rrn1">주민등록번호</label>
      <div className="flex items-center gap-2">
        <input
          id="rrn1"
          name="rrn1"
          className={`input min-w-0 text-center ${bad('rrn1')}`}
          inputMode="numeric"
          maxLength={6}
          placeholder="앞 6자리"
          onInput={digitsThenNext}
          data-next="rrn2"
          aria-invalid={hint && !hint.ok && hint.at === 'rrn1' ? true : undefined}
          aria-describedby="rrn-hint"
          required
        />
        <span className="text-mute">-</span>
        <input
          name="rrn2"
          type="password"
          className={`input min-w-0 text-center tracking-widest ${bad('rrn2')}`}
          inputMode="numeric"
          maxLength={7}
          placeholder="뒤 7자리"
          autoComplete="off"
          onInput={digitsThenNext}
          data-next="phone"
          aria-invalid={hint && !hint.ok && hint.at === 'rrn2' ? true : undefined}
          aria-describedby="rrn-hint"
          aria-label="주민등록번호 뒤 7자리"
          required
        />
      </div>
      <p
        id="rrn-hint"
        aria-live="polite"
        data-rrn-hint={hint ? (hint.ok ? 'ok' : 'bad') : 'note'}
        className={hint ? `mt-1.5 text-xs font-semibold ${hint.ok ? 'text-emerald-700' : 'text-amber-700'}` : 'hint'}
      >
        {/* ✏️ 정기 개선 2026-12-10 03:35: 맞는 순간 ✓ 줄이 0.25초 톡 튀어 나옴 (움직임 줄이기면 없음 · 예전: 글자만 바뀜) — 글은 그대로 */}
        {hint ? (
          hint.ok ? (
            <span key={hint.text} className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
              ✓ {hint.text} · 암호화해서 보관해요
            </span>
          ) : (
            hint.text
          )
        ) : (
          note
        )}
      </p>
      {/* ✏️ 정기 개선 2026-12-10 03:35: 한 줄 더 — 틀렸을 때 고치는 법 · 만 90세 이상 다시 보기 · 만 18세 미만 서류 (예전: 없음 · 위 한 줄은 그대로) */}
      {hint && (hint.sub || hint.warn || (minor && hint.ok && hint.age != null && hint.age < 18)) && (
        <div key={`${hint.ok}-${hint.text}`} data-rrn-more aria-live="polite" className="mt-1 grid gap-1 animate-[slide-down_0.2s_ease-out_both] motion-reduce:animate-none">
          {hint.sub && <p className="text-xs break-keep text-mute">{hint.sub}</p>}
          {hint.warn && (
            <p data-rrn-warn className="text-xs font-semibold break-keep text-amber-700">
              {hint.warn}
            </p>
          )}
          {minor && hint.ok && hint.age != null && hint.age < 18 && (
            <p data-rrn-minor={hint.age < 15 ? 'under15' : 'minor'} className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs break-keep text-amber-800">
              <span aria-hidden className="shrink-0">🧾</span>
              <span>
                <b className="font-bold">만 {hint.age}세</b>
                {' · '}
                {hint.age < 15 ? '일할 때 친권자 동의서와 취직인허증이 필요해요' : '일할 때 친권자 동의서가 필요해요'}
                <span className="block font-normal text-amber-700 opacity-80">가족관계증명서와 함께 일하는 회사에 내요</span>
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * 비밀번호·확인 칸 (모든 유형 공통).
 * 쓸 수 없는 번호(생년월일·휴대폰 번호·123456 등)는 '가입하기'를 누르기 전에 바로 알려 줌
 * (인사이트: 가입을 누른 뒤에야 '생년월일로 된 비밀번호는 쓸 수 없어요'를 보고 다시 입력하는 사람이 있었음).
 * 확인은 이 휴대폰 안에서만 — 서버도 같은 규칙으로 한 번 더 막음
 */
function PinFields() {
  const ref = useRef<HTMLDivElement>(null)
  const [len, setLen] = useState(0)
  // count: 아직 6자리를 다 쓰지 않음 (회색 'n/6자리') · 가입을 눌렀을 때 모자라면 주황으로 바뀌고 그 칸으로
  const [hint, setHint] = useState<{ ok: boolean; text: string; count?: boolean } | null>(null)
  // ✏️ 정기 개선 2026-12-31 22:35 (새로 추가 · 예전: 없음): 확인 칸까지 6자리 — 같으면 칸 안 ✓ 초록 / 다르면 칸 0.25초 흔들림 + 주황 테두리
  const [match, setMatch] = useState<'ok' | 'bad' | null>(null)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const val = (n: string) => {
      const el = form.elements.namedItem(n)
      return el instanceof HTMLInputElement ? el.value.replace(/\D/g, '') : ''
    }
    const check = () => {
      const pin = val('pin')
      const pin2 = val('pin2')
      setLen(pin.length)
      // ✏️ 정기 개선 2026-12-31 22:35: 두 칸 다 6자리일 때만 같음/다름 (✓는 쓸 수 있는 번호일 때만 아래에서 보임)
      setMatch(pin.length === 6 && pin2.length === 6 ? (pin2 === pin ? 'ok' : 'bad') : null)
      if (pin.length === 0) return setHint(null)
      // 쓰는 중: 몇 자리 썼는지 (이용 기록: 6자리가 안 된 채 가입을 눌러 '숫자 6자리로 정해 주세요'를 받는 사람이 있었음)
      if (pin.length < 6) return setHint({ ok: true, count: true, text: `숫자 6자리 · 지금 ${pin.length}자리` })
      const phone = val('phone')
      const births = birthCandidates(val('rrn1'), val('rrn2'))
      const weak = (births.length ? births : [null]).map((b) => weakPin(pin, { birthDate: b, phone: phone.length >= 10 ? phone : null })).find(Boolean)
      if (weak) return setHint({ ok: false, text: weak })
      if (pin2.length === 6 && pin2 !== pin) return setHint({ ok: false, text: '비밀번호 확인이 달라요. 같은 번호를 한 번 더 넣어 주세요.' })
      setHint({ ok: true, text: pin2.length === 6 ? '쓸 수 있는 비밀번호예요 · 확인도 같아요' : '쓸 수 있는 비밀번호예요' })
    }
    // 가입을 눌렀을 때: 6자리가 안 되거나 확인이 다르면 보내기 전에 그 칸으로 (서버까지 갔다 오지 않게)
    const onSubmit = (e: SubmitEvent) => {
      if (e.defaultPrevented) return // 위쪽 칸(사진·주민번호)이 먼저 멈춰 세웠으면 그쪽부터
      const photo = form.elements.namedItem('photo')
      if (photo instanceof HTMLInputElement && !photo.value && form.querySelector('[data-photo-field]')) return
      const pin = val('pin')
      const pin2 = val('pin2')
      const stop = (text: string, at: 'pin' | 'pin2') => {
        e.preventDefault()
        setHint({ ok: false, text })
        const el = form.elements.namedItem(at)
        if (el instanceof HTMLInputElement) {
          el.focus({ preventScroll: true })
          el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        }
      }
      if (pin.length > 0 && pin.length < 6) return stop(`비밀번호는 숫자 6자리예요 · 지금 ${pin.length}자리`, 'pin')
      if (pin.length === 6 && pin2.length > 0 && pin2 !== pin) return stop('비밀번호 확인이 달라요. 같은 번호를 한 번 더 넣어 주세요.', 'pin2')
    }
    form.addEventListener('input', check)
    form.addEventListener('submit', onSubmit)
    return () => {
      form.removeEventListener('input', check)
      form.removeEventListener('submit', onSubmit)
    }
  }, [])
  return (
    <div ref={ref} className="space-y-1.5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between gap-1">
            <label className="label" htmlFor="pin">
              비밀번호
            </label>
            <PinDots n={len} />
          </div>
          <input
            id="pin"
            name="pin"
            type="password"
            className={`input tracking-[0.3em] placeholder:tracking-normal ${hint && !hint.ok ? 'border-amber-400 ring-2 ring-amber-200' : ''}`}
            inputMode="numeric"
            maxLength={6}
            placeholder="숫자 6자리"
            autoComplete="new-password"
            onInput={digitsThenNext}
            data-next="pin2"
            aria-invalid={hint && !hint.ok ? true : undefined}
            aria-describedby="pin-hint"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="pin2">
            비밀번호 확인
          </label>
          {/* ✏️ 정기 개선 2026-12-31 22:35: 칸을 relative 상자로 감싸 같으면 오른쪽에 ✓ (0.25초 톡) · 다르면 흔들림 + 주황 테두리 (움직임 줄이기면 색만)
              예전: <input id="pin2" … className="input tracking-[0.3em] placeholder:tracking-normal" … /> 만 (글자·이름·규칙은 그대로) */}
          <div className="relative">
            <input
              id="pin2"
              name="pin2"
              type="password"
              className={`input tracking-[0.3em] placeholder:tracking-normal ${
                match === 'bad'
                  ? 'animate-shake border-amber-400 ring-2 ring-amber-200 [animation-duration:250ms] focus:border-amber-400 focus:ring-amber-200 motion-reduce:animate-none'
                  : match === 'ok' && hint?.ok && !hint.count
                    ? 'border-emerald-400 pr-9 ring-2 ring-emerald-100 focus:border-emerald-400 focus:ring-emerald-100'
                    : ''
              }`}
              data-pin2-match={match ?? undefined}
              aria-invalid={match === 'bad' ? true : undefined}
              inputMode="numeric"
              maxLength={6}
              placeholder="한 번 더"
              autoComplete="new-password"
              onInput={digitsOnly}
              required
            />
            {match === 'ok' && hint?.ok && !hint.count && (
              <span
                aria-hidden
                data-pin2-ok
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-base font-bold text-emerald-600"
              >
                <span className="inline-block animate-pop [animation-duration:250ms] motion-reduce:animate-none">✓</span>
              </span>
            )}
          </div>
          <PinReveal names={['pin', 'pin2']} />
        </div>
      </div>
      <p
        id="pin-hint"
        aria-live="polite"
        data-pin-hint={hint ? (hint.count ? 'count' : hint.ok ? 'ok' : 'weak') : 'rule'}
        className={`text-xs ${hint ? (hint.count ? 'text-sub tabular-nums' : hint.ok ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700') : 'text-mute'}`}
      >
        {hint ? `${hint.ok && !hint.count ? '✓ ' : ''}${hint.text}` : '생년월일·휴대폰 번호·123456 같은 번호는 안 돼요'}
      </p>
    </div>
  )
}

/**
 * 가입 화면 (유형별로 다름)
 * · 아르바이트: 얼굴 사진·주민번호(급여 신고)·급여 계좌·행사 경력
 * · 전문가: 아르바이트와 같은 본인 정보 + 전문 분야·소개·포트폴리오 (사업소득 3.3% 신고에 주민번호 필요)
 * · 외주 업체: 상호·사업자등록번호·담당자 (주민번호·얼굴 사진 없음)
 */
/**
 * 필수 동의 한 번에: 누르면 이 칸 아래의 동의(agree_…)를 모두 체크/해제하고, 하나씩 바꿔도 맞춰 움직임.
 * 각 동의는 그대로 따로 보이고 따로 고칠 수 있음 (내용 보기도 그대로)
 */
function AgreeAll() {
  const ref = useRef<HTMLInputElement>(null)
  const boxes = () => [...(ref.current?.closest('section')?.querySelectorAll<HTMLInputElement>('input[type=checkbox][name^="agree_"]') ?? [])]
  useEffect(() => {
    const section = ref.current?.closest('section')
    if (!section) return
    const sync = () => {
      if (ref.current) ref.current.checked = boxes().every((b) => b.checked)
    }
    section.addEventListener('change', sync)
    return () => section.removeEventListener('change', sync)
  }, [])
  return (
    <label className="flex items-center gap-2.5 rounded-xl bg-brand-50 px-3.5 py-3 font-bold text-brand-800" data-agree-all>
      <input
        ref={ref}
        type="checkbox"
        className="size-5 shrink-0 accent-brand-600"
        onChange={(e) => {
          const on = e.currentTarget.checked
          for (const b of boxes()) {
            if (b.checked === on) continue
            b.checked = on
            // 위의 진행 막대(필수 n/7)도 바로 맞게
            b.dispatchEvent(new Event('change', { bubbles: true }))
          }
        }}
      />
      필수 동의 모두 체크
    </label>
  )
}

/** 동의 내용 펼쳐 보기 */
function ConsentDetails({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <details className="rounded-xl bg-bg px-3.5 py-2.5 text-[13px] text-sub">
      <summary className="cursor-pointer font-semibold">내용 보기</summary>
      <dl className="mt-2 space-y-1.5">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt className="font-semibold text-ink">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

/** ✏️ 정기 개선 2026-12-25 06:35: 가입 화면에서 잠깐 남겨 두는 칸 (민감 정보는 빼고 · 새로 추가) */
const SIGNUP_DRAFT_FIELDS = ['name', 'phone', 'address', 'bank_name', 'account_holder', 'biz_name', 'biz_no', 'intro', 'portfolio_url']
/** ✏️ 정기 개선 2026-12-25 06:35: 회사로 시작하기 화면에서 잠깐 남겨 두는 칸 (비밀번호는 빼고 · 새로 추가) */
const COMPANY_DRAFT_FIELDS = ['company_name', 'business_no', 'ceo_name', 'name', 'phone']
/** ✏️ 정기 개선 2026-12-25 06:35: 기존 회사에 합류 화면에서 잠깐 남겨 두는 칸 (비밀번호는 빼고 · 새로 추가) */
const JOIN_DRAFT_FIELDS = ['code', 'name', 'phone']

export function SignupForm({ next, type }: { next: string; type: MemberType }) {
  const [state, action] = useActionState(signup, null)
  const vendor = type === 'vendor'
  const pro = type !== 'worker'
  // 계좌번호 몇 자리인지 바로 보여 주려고 (칸 자체는 그대로 폼이 읽음)
  const [acct, setAcct] = useState('')
  return (
    <form action={action} onReset={keepInputs} onSubmit={needPhotoFirst} className="space-y-5">
      <Honeypot />
      <SignupProgress required={vendor ? VENDOR_REQUIRED : PERSON_REQUIRED} />
      {/* ✏️ 정기 개선 2026-12-31 10:35: 휴대폰 키보드 '다음'(Enter)으로 다음 칸 — 예전: Enter = 바로 보내기(빈 칸 경고) · 마지막 칸은 그대로 보내기 (새로 추가) */}
      <EnterNext />
      {/* ✏️ 정기 개선 2026-12-25 06:35: 은행 앱 등에 다녀와 화면이 새로 떠도 적던 칸을 이어 쓰기 — 이름·휴대폰·주소·은행·예금주·업체 칸만 (주민번호·비밀번호·계좌번호·사진·동의는 안 남김) · 새로 추가 */}
      <FormDraft storeKey="signup-draft" fields={SIGNUP_DRAFT_FIELDS} />
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="member_type" value={type} />
      {vendor ? (
        <section className="card space-y-4">
          <h2 className="font-bold">업체 정보 <span className="text-sm font-medium text-rose-500">필수</span></h2>
          <div>
            <label className="label" htmlFor="biz_name">
              상호
            </label>
            <input id="biz_name" name="biz_name" className="input" autoComplete="organization" placeholder="예) ○○음향" required />
          </div>
          <div>
            <label className="label" htmlFor="biz_no">
              사업자등록번호
            </label>
            {/* 쓰는 대로 맞는 번호인지 바로 (잘못 치면 세금계산서·대금 지급에 그대로 들어가지 않게) */}
            <BizNoField id="biz_no" name="biz_no" placeholder="숫자 10자리" required hint="세금계산서·대금 지급에 쓰여요." />
          </div>
          <div>
            <label className="label" htmlFor="name">
              담당자 이름
            </label>
            <input id="name" name="name" className="input" autoComplete="name" placeholder="홍길동" required />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              담당자 휴대폰 번호
            </label>
            <PhoneField />
            <p className="hint">로그인 아이디로 쓰여요. 견적 요청 알림도 이 번호의 앱으로 와요.</p>
          </div>
          <PinFields />
        </section>
      ) : (
        <section className="card space-y-4">
          <h2 className="font-bold">기본 정보 <span className="text-sm font-medium text-rose-500">필수</span></h2>
          <div>
            <label className="label" htmlFor="name">
              이름
            </label>
            <input id="name" name="name" className="input" autoComplete="name" placeholder="홍길동" required />
          </div>
          <PhotoField />
          <RrnFields note={`${pro ? '용역 대금의 사업소득(3.3%) 신고에 필요해요.' : '임금 지급 시 세금·보험 신고에 필요해요.'} 암호화해서 보관해요.`} minor={!pro} /* ✏️ 정기 개선 2026-12-10 03:35: 알바(근로자) 가입이면 미성년 서류 안내 (예전: 없음) */ />
          <div>
            <label className="label" htmlFor="phone">
              휴대폰 번호
            </label>
            <PhoneField />
            <p className="hint">로그인 아이디로 쓰여요.</p>
          </div>
          <PinFields />
        </section>
      )}

      {pro && (
        <section className="card space-y-4">
          <h2 className="font-bold">
            {vendor ? '업체 소개' : '전문 분야'} <span className="text-sm font-medium text-mute">선택 · 담당자가 의뢰할 때 참고해요</span>
          </h2>
          <SpecialtyPicker />
          <input name="intro" className="input" maxLength={100} placeholder={vendor ? '한 줄 소개 (예: 행사 음향·조명 장비 임대·설치 10년)' : '한 줄 소개 (예: 공연·행사 음향 엔지니어 7년)'} />
          <input name="portfolio_url" className="input" inputMode="url" placeholder="포트폴리오·홈페이지 주소 (https://…)" />
        </section>
      )}

      <section className="card space-y-4">
        <h2 className="font-bold">
          {vendor ? '대금 받을 계좌' : pro ? '용역 대금 받을 계좌' : '급여 받을 계좌'} <span className="text-sm font-medium text-mute">선택 · 나중에 입력해도 돼요</span>
        </h2>
        {/* 칸마다 이름표 (값을 넣어도 무슨 칸인지 보이게) · 계좌번호는 쓰는 대로 몇 자리인지 */}
        <div className="grid grid-cols-[1fr_1.2fr] gap-3">
          <div className="min-w-0">
            <label className="label" htmlFor="bank_name">
              은행
            </label>
            <select id="bank_name" name="bank_name" className="input" defaultValue="" data-placeholder /* ✏️ 정기 개선 2026-12-12 01:35: 고르기 전엔 흐린 글자 (globals.css) · 예전: 없음 */>
              <option value="">은행 선택</option>
              {BANKS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label className="label" htmlFor="bank_account">
              계좌번호
            </label>
            <input id="bank_account" name="bank_account" className="input" inputMode="numeric" placeholder="숫자만" onInput={(e) => setAcct(e.currentTarget.value)} onPaste={onAccountPaste} />
          </div>
        </div>
        <div className="-mt-2">
          <AccountDigits value={acct} fallback="계좌번호는 숫자 10~16자리예요" />
          {/* ✏️ 정기 개선 2026-12-12 01:35: 계좌번호와 은행 칸이 엇갈려 보이면 '○○ 계좌 같아요 · ○○로 고르기' (막지는 않음) · 예전: 자리 수 줄만 */}
          <BankGuess />
        </div>
        <div>
          <label className="label" htmlFor="account_holder">
            예금주
          </label>
          <input id="account_holder" name="account_holder" className="input" placeholder={vendor ? '비우면 상호' : '비우면 본인 이름'} />
        </div>
        {/* 알바: 위에 쓴 이름과 예금주가 다르면 바로 한 줄 (전문가·업체는 상호 계좌도 써서 안 봄) */}
        {!vendor && !pro && <HolderHint />}
        {!vendor && (
          <div>
            <label className="label" htmlFor="address">
              주소 <span className="font-normal text-mute">(선택)</span>
            </label>
            <input id="address" name="address" className="input" placeholder="예) 진주시 남강로 123" autoComplete="street-address" />
            {/* ✏️ 정기 개선 2026-12-30 13:35 — 새로 추가: 주소를 적었는데 동·번지(숫자)가 없으면 바로 아래 한 줄 (선택 칸이라 막지 않음) · 예전: 주소 칸만 */}
            <AddrHint name="address" kind="worker" className="mt-1.5" />
          </div>
        )}
      </section>

      {!vendor && (
        <section className="card space-y-3">
          {/* 제목 한 줄 + 짧은 안내 한 줄 (360px에서 제목 옆 안내가 두 줄로 꺾이지 않게) */}
          <div data-signup-careers>
            <h2 className="font-bold">
              {pro ? '참여한 행사·공연' : '행사 경력'} <span className="text-sm font-medium text-mute">선택</span>
            </h2>
            <p className="text-xs text-mute">가입한 뒤 내 정보에서도 적을 수 있어요</p>
          </div>
          <CareerEditor />
        </section>
      )}

      <section className="card space-y-3 text-sm">
        <div>
          <h2 className="font-bold">동의</h2>
          <p className="text-xs text-mute">해피워크 · 운영 주식회사 소켓씨앤씨</p>
        </div>
        <AgreeAll />
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="agree_privacy" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
          <span>
            <b>[필수]</b> 개인정보 수집·이용 동의
          </span>
        </label>
        <ConsentDetails items={PRIVACY_ITEMS} />
        {/* 지원·근무하는 회사(외주 업체는 거래 회사)에 제공: 수집·이용과 따로 동의 */}
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="agree_third" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
          <span>
            <b>[필수]</b> 개인정보 제3자 제공 동의
            <span className="block text-[13px] text-mute">{vendor ? '견적을 요청하는 회사에 제공' : '지원·근무하는 구인 회사에 제공'}</span>
          </span>
        </label>
        <ConsentDetails items={vendor ? THIRD_PARTY_ITEMS_VENDOR : THIRD_PARTY_ITEMS} />
        {!vendor && (
          <label className="flex items-start gap-2.5">
            <input type="checkbox" name="agree_rrn" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
            <span>
              <b>[필수]</b> 고유식별정보(주민등록번호) 처리 안내를 확인했습니다.
              <span className="mt-1 block text-[13px] text-mute">{RRN_NOTICE}</span>
            </span>
          </label>
        )}
      </section>

      <FormMessage state={state} />
      {state?.code === 'dup_phone' && <LoginWithPhone next={next} />}
      {state?.code === 'dup_rrn' && (
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="btn-primary w-full animate-pop py-3.5 text-base">
          로그인하러 가기 →
        </Link>
      )}
      {/* 이미 가입된 사람이면 로그인이 먼저 보이게 가입 버튼은 회색으로 */}
      <SubmitButton className={`${state?.code ? 'btn-gray' : 'btn-primary'} w-full py-3.5 text-base`} pendingText="가입 중…">
        {MEMBER_TYPES[type].label}로 가입하기
      </SubmitButton>
      <p className="text-center text-sm text-mute">
        이미 가입했나요?{' '}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-600">
          로그인
        </Link>
      </p>
    </form>
  )
}

/**
 * 회사로 시작하기: 회사 정보 + 담당자(관리자) 계정 → 바로 관리자 화면.
 * signedIn: 이미 로그인한 관리자면 회사 정보만 (한 관리자가 여러 회사 운영)
 */
/**
 * 담당자 이름: 작은 회사는 대표가 직접 관리하는 일이 많아서 위에 쓴 대표자 이름을 한 번에 넣는 칩
 * · 대표자 이름을 쓰고 담당자 칸이 비어 있을 때만 · 넣으면(또는 같게 쓰면) '✓ 대표자와 같아요'
 */
function ManagerName({ ceo }: { ceo: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [val, setVal] = useState('')
  const c = ceo.trim()
  const v = val.trim()
  return (
    <div>
      <label className="label" htmlFor="name">
        담당자 이름
      </label>
      <input ref={ref} id="name" name="name" className="input" autoComplete="name" placeholder="홍길동" required onInput={(e) => setVal(e.currentTarget.value)} />
      {c && v === c ? (
        <p className="mt-1.5 animate-pop text-[13px] font-semibold text-emerald-600" data-same-ceo="on">
          ✓ 대표자와 같아요
        </p>
      ) : (
        c &&
        !v && (
          <button
            type="button"
            className="mt-1.5 inline-flex max-w-full animate-pop items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-sub transition hover:border-brand-500 hover:text-brand-700 active:scale-95 motion-reduce:transition-none"
            data-same-ceo="off"
            onClick={() => {
              if (!ref.current) return
              ref.current.value = c
              setVal(c)
              // ✏️ 정기 개선 2026-12-30 10:35: 채운 칸 테두리가 한 번 퍼져 어디에 들어갔는지 보이게 (0.3초 · 움직임 줄이기면 없음 · 새로 추가)
              ringFilled(ref.current)
              // 다음 칸(휴대폰 번호)으로 바로
              document.getElementById('phone')?.focus()
            }}
          >
            <span className="shrink-0">대표자와 같아요</span>
            <span className="min-w-0 truncate font-medium text-mute">· {c}</span>
          </button>
        )
      )}
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-30 10:35 새 부품: 칩으로 채운 입력칸 테두리가 한 번 퍼짐 ([data-filled] 0.3초 · 움직임 줄이기면 없음 · FormDraft와 같은 표시)
 */
function ringFilled(el: HTMLElement) {
  el.removeAttribute('data-filled')
  void el.offsetWidth
  el.setAttribute('data-filled', '')
  window.setTimeout(() => el.removeAttribute('data-filled'), 400)
}

/**
 * ✏️ 정기 개선 2026-12-30 10:35: 이름 뒤 '와/과' (받침 있으면 '과' · 한글이 아니면 '와') — 테스트와 · 해피인력과 · 외 1곳과
 * 끝이 숫자면 읽는 소리로 (0 영·1 일·3 삼·6 육·7 칠·8 팔 → '과' · 2 이·4 사·5 오·9 구 → '와') — 둘째691과 · 셋째692와
 */
const withWa = (s: string) => {
  const last = s.slice(-1)
  if (/[0-9]/.test(last)) return `${s}${'013678'.includes(last) ? '과' : '와'}`
  const c = s.charCodeAt(s.length - 1) - 0xac00
  return `${s}${c >= 0 && c < 11172 && c % 28 !== 0 ? '과' : '와'}`
}

/**
 * ✏️ 정기 개선 2026-12-30 10:35 새 부품: 이미 관리자로 회사를 맡고 있으면 새 회사의 대표자 이름 칸 아래에 '내 다른 회사와 같은 대표' 칩
 * · own: 서버가 준 내 소속 회사만 (최고 관리자 권한으로 들어가는 남의 회사는 없음) · 대표자 이름이 적힌 회사만
 * · 칸이 비어 있을 때만 칩 (같은 이름은 한 칩 · 2개까지) · 누르면 칸만 채움 (서버 규칙·저장은 예전 그대로)
 * · 칩으로 넣었거나 같게 쓰면 '✓ ○○와 같은 대표예요' (0.25초 톡 · 움직임 줄이기면 바로)
 */
function CeoFromOwn({ own, ceo }: { own: { name: string; ceo?: string }[]; ceo: string }) {
  const picks: { ceo: string; co: string; more: number }[] = []
  for (const c of own) {
    const n = (c.ceo ?? '').trim()
    if (!n) continue
    const hit = picks.find((p) => p.ceo === n)
    if (hit) hit.more += 1
    else picks.push({ ceo: n, co: companyParts(c.name).core || c.name, more: 0 })
  }
  if (!picks.length) return null
  const typed = ceo.trim()
  const same = typed ? picks.find((p) => p.ceo === typed) : undefined
  if (same)
    return (
      <p className="mt-1.5 animate-pop text-[13px] font-semibold text-emerald-600 [animation-duration:250ms] motion-reduce:animate-none" data-ceo-own="same">
        ✓ {withWa(`${same.co}${same.more > 0 ? ` 외 ${same.more}곳` : ''}`)} 같은 대표예요
      </p>
    )
  if (typed) return null
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5" data-ceo-own="chips">
      <span className="shrink-0 text-xs font-semibold text-mute">내 다른 회사와 같은 대표면</span>
      {picks.slice(0, 2).map((p) => (
        <button
          key={p.ceo}
          type="button"
          className="inline-flex max-w-full animate-pop items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-sub transition [animation-duration:200ms] hover:border-brand-500 hover:text-brand-700 active:scale-95 motion-reduce:animate-none motion-reduce:transition-none"
          data-ceo-pick={p.ceo}
          onClick={() => {
            const el = document.getElementById('ceo_name')
            if (!(el instanceof HTMLInputElement)) return
            el.value = p.ceo
            // 위 칸의 onInput(setCeo)이 바로 따라오게 · 칸 테두리 한 번 퍼짐
            el.dispatchEvent(new Event('input', { bubbles: true }))
            ringFilled(el)
          }}
        >
          <span className="shrink-0">{p.ceo}</span>
          <span className="min-w-0 truncate font-medium text-mute">
            · {p.co}
            {p.more > 0 ? ` 외 ${p.more}곳` : ''}
          </span>
        </button>
      ))}
    </div>
  )
}

/** ✏️ 정기 개선 2026-12-13 07:35: 회사 이름 비교용 — 법인 표시('주식회사'·㈜ 등)·띄어쓰기·영문 대소문자는 빼고 부르는 이름만 (새로 추가) */
const nameKey = (s: string) => companyParts(s).core.replace(/\s+/g, '').toLowerCase()

/**
 * own: ✏️ 정기 개선 2026-12-13 07:35 — 로그인한 관리자가 대표·관리자로 있는 회사 (서버가 소속 회사만 줌 · 최고 관리자 권한으로 들어가는 남의 회사는 없음)
 * 같은 이름을 쓰면 회사 이름 칸 아래 · 같은 사업자등록번호면 번호 칸 아래에 '그 회사로 가기' (막지는 않음 · 서버 규칙은 예전 그대로)
 */
// ✏️ 정기 개선 2026-12-30 10:35: own에 대표자 이름(ceo)도 받음 (예전: { id; name; biz }만)
export function CompanySignupForm({ signedIn, own = [] }: { signedIn: boolean; own?: { id: string; name: string; biz: string; ceo?: string }[] }) {
  const [state, action] = useActionState(signupCompany, null)
  const [ceo, setCeo] = useState('')
  // ✏️ 정기 개선 2026-12-13 07:35: 지금 쓴 회사 이름과 부르는 이름이 같은 내 회사 (2글자 이상일 때만 · 새로 추가)
  const [coName, setCoName] = useState('')
  const typed = nameKey(coName)
  const nameHit = typed.length >= 2 ? own.find((c) => nameKey(c.name) === typed) : undefined
  return (
    <>
    {/* ✏️ 정기 개선 2026-12-13 07:35: '그 회사로 가기' 버튼이 보내는 빈 폼 (가입 칸과 따로 · 내 회사가 있을 때만 · 새로 추가) */}
    {own.length > 0 && <OwnSwitchForm />}
    <form action={action} onReset={keepInputs} className="space-y-5">
      <Honeypot />
      {/* ✏️ 정기 개선 2026-12-31 10:35: 키보드 '다음'(Enter)으로 다음 칸 — 예전: Enter = 바로 보내기 · 마지막 칸은 그대로 보내기 (새로 추가) */}
      <EnterNext />
      {/* ✏️ 정기 개선 2026-12-25 06:35: 사업자등록증을 보러 다른 앱에 다녀와도 적던 칸 이어 쓰기 (비밀번호는 안 남김 · 새로 추가) */}
      <FormDraft storeKey="company-draft" fields={COMPANY_DRAFT_FIELDS} />
      <section className="card space-y-4">
        <h2 className="font-bold">
          회사 정보 <span className="text-sm font-medium text-rose-500">필수</span>
        </h2>
        <div>
          <label className="label" htmlFor="company_name">
            회사 이름 (상호)
          </label>
          {/* ✏️ 정기 개선 2026-12-13 07:35: onInput·data-own 추가 (예전: 칸만) */}
          <input
            id="company_name"
            name="company_name"
            className="input"
            autoComplete="organization"
            placeholder="예) 주식회사 해피이벤트"
            required
            onInput={own.length ? (e) => setCoName(e.currentTarget.value) : undefined}
            data-own={nameHit?.id}
          />
          {/* ✏️ 정기 개선 2026-12-13 07:35: 이미 맡고 있는 회사와 부르는 이름이 같아요 — 주황 한 줄 + 그 회사로 가기 · 0.25초 톡 (움직임 줄이기면 바로) · 막지는 않음 (새로 추가) */}
          {nameHit && (
            <p key={nameHit.id} className="mt-1.5 animate-pop text-[13px] font-semibold text-amber-700 [animation-duration:250ms] motion-reduce:animate-none" role="status" data-own-name={nameHit.id}>
              이미 맡고 있는 회사와 이름이 같아요 · <OwnCompanySwitch id={nameHit.id} name={nameHit.name} />
            </p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="business_no">
            사업자등록번호
          </label>
          {/* 쓰는 대로 맞는 번호인지 바로 + 이미 해피워크를 쓰는 회사면 그 자리에서 '기존 회사에 합류'로 (다 쓰고 가입을 눌러서야 막히지 않게) */}
          <BizNoField placeholder="숫자 10자리" required checkTaken="signup" hint="사업자등록증의 번호예요. 계약서·명세서에 들어가요." own={own /* ✏️ 정기 개선 2026-12-13 07:35: 내 회사 번호면 그 회사로 가기 (예전: 없음) */} />
        </div>
        <div>
          <label className="label" htmlFor="ceo_name">
            대표자 이름
          </label>
          <input id="ceo_name" name="ceo_name" className="input" placeholder="홍길동" required onInput={(e) => setCeo(e.currentTarget.value)} />
          {/* ✏️ 정기 개선 2026-12-30 10:35: 이미 맡은 회사가 있으면 '내 다른 회사와 같은 대표' 칩 (칸만 채움 · 새로 추가) */}
          {signedIn && own.length > 0 && <CeoFromOwn own={own} ceo={ceo} />}
        </div>
      </section>

      {!signedIn && (
        <>
          <section className="card space-y-4">
            <h2 className="font-bold">
              담당자 (관리자 계정) <span className="text-sm font-medium text-rose-500">필수</span>
            </h2>
            <ManagerName ceo={ceo} />
            <div>
              <label className="label" htmlFor="phone">
                휴대폰 번호 (로그인할 때 써요)
              </label>
              <PhoneField />
            </div>
            <PinFields />
          </section>
          <section className="card space-y-3 text-sm">
            <h2 className="font-bold">동의</h2>
            <label className="flex items-start gap-2.5">
              <input type="checkbox" name="agree_privacy" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
              <span>
                <b>[필수]</b> 담당자 개인정보 수집·이용에 동의합니다.
              </span>
            </label>
          </section>
        </>
      )}

      <FormMessage state={state} />
      {state?.code === 'dup_phone' && <LoginWithPhone next="/start" />}
      <SubmitButton className={`${state?.code ? 'btn-gray' : 'btn-primary'} w-full py-3.5 text-base`} pendingText="회사 만드는 중…">
        회사로 시작하기
      </SubmitButton>
      {!signedIn && (
        <p className="text-center text-sm text-mute">
          이미 관리자 계정이 있나요?{' '}
          <Link href="/login?next=/start" className="font-semibold text-brand-600">
            로그인
          </Link>
        </p>
      )}
    </form>
    </>
  )
}

/** 회사 코드 입력: 대문자로, 4자리마다 줄표 (ABCD-EFGH) */
function joinCodeInput(e: React.FormEvent<HTMLInputElement>) {
  const el = e.currentTarget
  const v = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  el.value = v.length > 4 ? `${v.slice(0, 4)}-${v.slice(4)}` : v
}

/**
 * ✏️ 정기 개선 2026-12-30 11:35 새 함수: 붙여 넣은 글에서 회사 코드 8자리만 골라냄 (못 찾으면 null)
 *   대표 관리자가 보내는 초대 글은 '…관리자로 가입해 주세요.\n회사 코드: ABCD-EFGH\nhttps://…/start?tab=join&code=ABCDEFGH' 꼴
 *   ① 코드만(띄어쓰기·줄표 섞여도) ② 링크의 code= ③ '코드'·'코드는' 바로 뒤 ④ 글 속 ABCD-EFGH 꼴이 하나뿐이고 영문이 섞였을 때
 *   (전화번호 010-1234-5678의 1234-5678은 앞뒤에 줄표가 붙어 있어 고르지 않음)
 */
function codeFromPaste(text: string): string | null {
  const t = text.normalize('NFKC')
  const pick = (s?: string) => {
    const v = (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    return v.length === 8 ? v : null
  }
  const only = t.trim()
  if (only.length <= 12 && /^[A-Za-z0-9\s-]+$/.test(only)) return pick(only)
  const q = t.match(/[?&]code=([A-Za-z0-9]{4}-?[A-Za-z0-9]{4})(?![A-Za-z0-9])/i)
  if (q) return pick(q[1])
  const k = t.match(/코드(?:는|가)?\s*[:：]?\s*([A-Za-z0-9]{4}[-\s]?[A-Za-z0-9]{4})(?![A-Za-z0-9-])/)
  if (k) return pick(k[1])
  const all = [...new Set((t.match(/(?<![A-Za-z0-9-])[A-Za-z0-9]{4}-[A-Za-z0-9]{4}(?![A-Za-z0-9-])/g) ?? []).map((s) => s.toUpperCase()))].filter((s) => /[A-Z]/.test(s))
  return all.length === 1 ? pick(all[0]) : null
}

/**
 * 기존 회사에 관리자로 가입 신청: 대표 관리자에게 받은 회사 코드 + (처음이면) 관리자 계정.
 * 대표 관리자가 승인하면 관리자 화면이 열림
 */
export function JoinCompanyForm({ signedIn, name, code, worker }: { signedIn: boolean; name?: string; code: string; worker: boolean }) {
  const [state, action] = useActionState(requestJoin, null)
  // 코드 8자리를 다 넣으면 어느 회사인지 바로 (잘못 친 코드로 내 정보까지 다 쓰고 나서야 막히지 않게) · 마지막에 친 코드의 답만 씀
  // ✏️ 정기 개선 2026-12-03 19:36: mine(이미 내 회사)·asked(이미 신청함)도 받음 (예전: { name: string }만)
  const [co, setCo] = useState<null | 'checking' | 'none' | { name: string; mine?: boolean; asked?: boolean }>(null)
  const seq = useRef(0)
  const peek = (raw: string) => {
    const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
    const my = ++seq.current
    if (c.length !== 8) return setCo(null)
    setCo('checking')
    joinCodeCompany(c)
      // ✏️ 정기 개선 2026-12-03 19:36: 예전 .then((r) => … setCo('name' in r ? { name: r.name } : …)) → mine·asked도 그대로
      .then((r) => seq.current === my && setCo('name' in r ? { name: r.name, mine: r.mine, asked: r.asked } : 'none' in r ? 'none' : null))
      .catch(() => seq.current === my && setCo(null))
  }
  // 초대 링크(?code=)로 왔으면 열자마자 확인
  useEffect(() => {
    if (code) peek(code)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // ✏️ 정기 개선 2026-12-30 11:35: 초대 글·링크를 통째로 붙여 넣어도 코드만 골라 넣기 (새로 추가)
  //   예전: 칸이 9자까지라 글 앞부분 9자만 들어가 '해피워크에서…'·'https://h…'가 잘린 채 엉뚱한 글자가 됨
  //   코드만 붙여 넣으면(앞뒤 띄어쓰기 포함) 칸을 코드로 채우기만 · 글에서 골라냈을 때만 아래 '✓ 코드만 골라 넣었어요' 줄
  //   못 찾으면 칸은 그대로 두고 '코드를 못 찾았어요' 줄 · 9자 이하의 일부 코드는 예전 그대로 붙여 넣어짐
  const [pasted, setPasted] = useState<null | { kind: 'ok' | 'miss'; n: number }>(null)
  const onCodePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const raw = e.clipboardData.getData('text')
    const c = codeFromPaste(raw)
    const n = (pasted?.n ?? 0) + 1
    if (!c) {
      if (raw.trim().length <= 9) return
      e.preventDefault()
      setPasted({ kind: 'miss', n })
      return
    }
    e.preventDefault()
    const el = e.currentTarget
    el.value = `${c.slice(0, 4)}-${c.slice(4)}`
    // 직접 친 것처럼 입력 이벤트를 보내 줄표 맞추기·어느 회사인지 확인·적던 칸 이어 쓰기가 그대로 돎
    el.dispatchEvent(new Event('input', { bubbles: true }))
    ringFilled(el)
    const plain = raw.trim().toUpperCase().replace(/[\s-]/g, '') === c
    setPasted(plain ? null : { kind: 'ok', n })
  }
  return (
    <form action={action} onReset={keepInputs} className="space-y-5">
      <Honeypot />
      {/* ✏️ 정기 개선 2026-12-25 06:35: 받은 코드를 보러 문자·메신저에 다녀와도 적던 칸 이어 쓰기 (비밀번호는 안 남김 · 초대 링크로 채워진 코드는 그대로 · 새로 추가) */}
      <FormDraft storeKey="join-draft" fields={JOIN_DRAFT_FIELDS} />
      <section className="card space-y-4">
        <h2 className="font-bold">
          회사 코드 <span className="text-sm font-medium text-rose-500">필수</span>
        </h2>
        <div>
          <label className="label" htmlFor="code">
            대표 관리자에게 받은 코드
          </label>
          <input
            id="code"
            name="code"
            defaultValue={code}
            className="input font-mono text-lg tracking-[0.2em] uppercase"
            placeholder="ABCD-EFGH"
            maxLength={9}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onInput={(e) => {
              joinCodeInput(e)
              peek(e.currentTarget.value)
              setPasted(null) // ✏️ 정기 개선 2026-12-30 11:35: 다시 고쳐 치면 붙여 넣기 안내 줄은 닫음 (새 줄)
            }}
            onPaste={onCodePaste} // ✏️ 정기 개선 2026-12-30 11:35: 초대 글·링크 붙여 넣기 (새 줄)
            aria-describedby="code-check"
            aria-invalid={co === 'none' || undefined}
            data-missing={co === 'none' ? '' : undefined}
            required
          />
          <p
            id="code-check"
            aria-live="polite"
            data-join-check={co === null ? 'idle' : typeof co === 'string' ? co : 'found'}
            className={`hint mt-1 ${co === 'none' ? 'font-semibold text-amber-700' : typeof co === 'object' && co ? 'font-semibold text-emerald-700' : ''}`}
          >
            {co === 'checking' ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" aria-hidden />
                어느 회사 코드인지 확인 중…
              </span>
            ) : co === 'none' ? (
              <span className="block animate-[pop_0.25s_var(--ease-spring)_both]">코드에 맞는 회사가 없어요 · 대표 관리자에게 다시 확인해 주세요</span>
            ) : co && (co.mine || co.asked) ? (
              // ✏️ 정기 개선 2026-12-03 19:36: 이미 내 회사·이미 신청한 회사 코드면 신청을 누르기 전에 바로 알려 주고 갈 곳으로
              //   (예전: 같은 '✓ ○○에 합류 신청해요'가 나오고, 누른 뒤에야 '이미 ○○ 관리자예요'·기다리는 화면)
              //   한 줄: '✓ 테스트 · 이미 관리자예요   관리자 화면 →' (주식회사는 빼고 · 길게 누르면 전체 이름)
              <span
                className={`flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-2 motion-reduce:animate-none ${co.mine ? 'text-brand-700' : 'text-amber-700'}`}
                data-join-company
                data-join-already={co.mine ? 'mine' : 'asked'}
              >
                <span className="flex min-w-0 items-center" title={co.name}>
                  <span className="shrink-0">{co.mine ? '✓' : '⏳'}&nbsp;</span>
                  <b className="min-w-0 truncate">{companyParts(co.name).core.trim()}</b>
                  <span className="shrink-0">&nbsp;· {co.mine ? '이미 관리자예요' : '이미 신청했어요'}</span>
                </span>
                <Link href={co.mine ? '/admin' : '/start/wait'} className="ml-auto shrink-0 font-bold underline underline-offset-2" data-join-already-go>
                  {co.mine ? '관리자 화면 →' : '기다리는 화면 →'}
                </Link>
              </span>
            ) : co ? (
              // 회사 이름이 길면 이름만 …로 줄이고 '에 합류 신청해요'는 붙여서 그대로
              <span className="flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center" data-join-company>
                <span className="shrink-0">✓&nbsp;</span>
                <b className="min-w-0 truncate">{co.name}</b>
                <span className="shrink-0">에 합류 신청해요</span>
              </span>
            ) : (
              '대표 관리자의 회사 설정 화면에 있어요.'
            )}
          </p>
          {/* ✏️ 정기 개선 2026-12-30 11:35: 붙여 넣은 글에서 코드를 골랐을 때·못 찾았을 때 한 줄 (톡 0.2초 · 움직임 줄이기면 그냥 보임 · 새로 추가) */}
          {pasted && (
            <p
              key={pasted.n}
              className={`mt-1 animate-[pop_0.2s_var(--ease-spring)_both] text-xs font-semibold motion-reduce:animate-none ${pasted.kind === 'ok' ? 'text-emerald-700' : 'text-amber-700'}`}
              data-code-paste={pasted.kind}
            >
              {pasted.kind === 'ok' ? '✓ 붙여 넣은 글에서 코드만 골라 넣었어요' : '붙여 넣은 글에서 코드를 못 찾았어요 · 영문·숫자 8자리 코드만 넣어 주세요'}
            </p>
          )}
        </div>
      </section>

      {signedIn ? (
        <div className="card space-y-1 text-sm">
          <p>
            <b>{name}</b>님 계정으로 신청해요.
          </p>
          {worker && <p className="font-semibold text-amber-700">관리자가 되면 이 번호로는 알바 지원을 할 수 없어요.</p>}
        </div>
      ) : (
        <>
          <section className="card space-y-4">
            <h2 className="font-bold">
              내 정보 (관리자 계정) <span className="text-sm font-medium text-rose-500">필수</span>
            </h2>
            <div>
              <label className="label" htmlFor="name">
                이름
              </label>
              <input id="name" name="name" className="input" autoComplete="name" placeholder="홍길동" required />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                휴대폰 번호 (로그인할 때 써요)
              </label>
              <PhoneField />
            </div>
            <PinFields />
          </section>
          <section className="card space-y-3 text-sm">
            <h2 className="font-bold">동의</h2>
            <label className="flex items-start gap-2.5">
              <input type="checkbox" name="agree_privacy" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
              <span>
                <b>[필수]</b> 개인정보 수집·이용 동의
              </span>
            </label>
          </section>
        </>
      )}

      <FormMessage state={state} />
      {state?.code === 'dup_phone' && <LoginWithPhone next="/start?tab=join" />}
      <SubmitButton className={`${state?.code ? 'btn-gray' : 'btn-primary'} w-full py-3.5 text-base`} pendingText="신청하는 중…">
        관리자 가입 신청
      </SubmitButton>
      {!signedIn && (
        <p className="text-center text-sm text-mute">
          이미 가입했나요?{' '}
          <Link href={`/login?next=${encodeURIComponent('/start?tab=join')}`} className="font-semibold text-brand-600">
            로그인
          </Link>
        </p>
      )}
    </form>
  )
}

export function SetupForm() {
  const [state, action] = useActionState(setupAdmin, null)
  return (
    <form action={action} onReset={keepInputs} className="card space-y-4">
      <div>
        <label className="label">설치 코드</label>
        <input name="code" className="input" placeholder="ADMIN_SETUP_CODE 값" required />
        <p className="hint">Vercel 환경변수에 넣은 ADMIN_SETUP_CODE 값입니다.</p>
      </div>
      <div>
        <label className="label">관리자 이름</label>
        <input name="name" className="input" required />
      </div>
      <div>
        <label className="label">휴대폰 번호 (로그인 아이디)</label>
        {/* ✏️ 정기 개선 2026-12-30 08:35: '+82 10-…'도 잘리지 않게 13 → 20 (formatPhone이 010-…으로 바꿈) */}
        <input name="phone" className="input" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" maxLength={20} onInput={formatPhone} required />
      </div>
      <div>
        <label className="label">비밀번호 (숫자 6자리)</label>
        <input name="pin" type="password" className="input" inputMode="numeric" maxLength={6} onInput={digitsOnly} required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">관리자 계정 만들기</SubmitButton>
    </form>
  )
}

/**
 * 관리자 계정이 다른 회사 공고에 근무자로 처음 지원할 때 한 번만 넣는 근무자 정보 (사용자 요청 2026-11-07 '한 계정으로 두 역할').
 * 아르바이트 가입과 같은 주민번호 칸·동의 (개인정보 수집·이용은 관리자 가입 때 이미 동의) · 넣으면 화면이 지원 칸으로 바뀜
 */
export function WorkerIdentityForm() {
  const router = useRouter()
  const [state, action] = useActionState(addWorkerIdentity, null)
  useEffect(() => {
    if (state?.ok) router.refresh()
  }, [state, router])
  return (
    <form action={action} className="card space-y-4" data-worker-identity>
      <div>
        <p className="font-bold">처음 한 번 근무자 정보를 넣어 주세요</p>
        <p className="text-sm text-sub">관리자 계정 그대로 다른 회사에서 일할 수 있어요 · 근로계약과 신고에 필요해요</p>
      </div>
      <RrnFields note="암호화해서 보관하고, 지원·근무하는 회사만 신고용으로 봐요" minor /* ✏️ 정기 개선 2026-12-10 03:35: 미성년 서류 안내 (예전: 없음) */ />
      <div className="space-y-3 text-sm">
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="agree_third" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
          <span>
            <b>[필수]</b> 개인정보 제3자 제공 동의
            <span className="block text-[13px] text-mute">지원·근무하는 구인 회사에 제공</span>
          </span>
        </label>
        <ConsentDetails items={THIRD_PARTY_ITEMS} />
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="agree_rrn" className="mt-0.5 size-5 shrink-0 accent-brand-600" required />
          <span>
            <b>[필수]</b> 고유식별정보(주민등록번호) 처리 안내를 확인했습니다.
            <span className="mt-1 block text-[13px] text-mute">{RRN_NOTICE}</span>
          </span>
        </label>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3.5 text-base">근무자 정보 넣기</SubmitButton>
    </form>
  )
}
