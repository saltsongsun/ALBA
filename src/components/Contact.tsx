import { phoneFmt } from '@/lib/format'
import CopyPhone from './CopyPhone' // ✏️ 정기 개선 2026-12-23 16:35 (새로 추가)
import SmsLink from './SmsLink' // ✏️ 정기 개선 2026-12-31 15:35 (새로 추가): 첫 줄을 채운 문자

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  )
}

function MessageIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" />
    </svg>
  )
}

/** 누르면 휴대폰의 전화·문자 앱이 바로 열리는 버튼 (번호가 없으면 아무것도 그리지 않음) */
export function ContactButtons({
  phone,
  name,
  showNumber = true,
  urgent = false,
  stack = false,
  smsBody,
}: {
  phone: string | null | undefined
  name?: string
  showNumber?: boolean
  /** 카드가 '전화로 확인'을 권할 때: 전화 버튼을 꽉 찬 초록으로 (다음에 누를 곳이 바로 보이게) · 처음 그릴 때 한 번 톡 */
  urgent?: boolean
  /** 표 칸처럼 좁은 곳: 번호는 한 줄, 그 아래 전화·문자를 나란히 (번호·전화·문자가 제각각 꺾여 줄이 높아지지 않게) */
  stack?: boolean
  /** ✏️ 정기 개선 2026-12-31 15:35 (새로 추가): 문자 앱에 미리 넣을 첫 줄 (예: '[회사 · 공고] ') — 여러 회사 문자를 받는 사람이 어디서 온 건지 바로 알게
   *  안 넘기면 예전 그대로 sms:번호 (글 없음) */
  smsBody?: string
}) {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits.length < 9) return null
  const who = name ? `${name}에게 ` : ''
  const buttons = (
    <>
      <a
        href={`tel:${digits}`}
        className={`contact-btn ${urgent ? 'animate-pop bg-emerald-600 text-white shadow-sm hover:bg-emerald-700' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
        aria-label={`${who}전화`}
        data-call-urgent={urgent ? '' : undefined}
      >
        <PhoneIcon />
        전화
      </a>
      {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody가 있으면 첫 줄을 채운 문자 + 누른 뒤 안내 (SmsLink · 버튼 글자·모양은 그대로)
          예전: 아래 <a href={`sms:${digits}`} …> 하나만 */}
      {smsBody?.trim() ? (
        <SmsLink digits={digits} body={smsBody} className="contact-btn bg-brand-50 text-brand-700 hover:bg-brand-100" label={`${who}문자`}>
          <MessageIcon />
          문자
        </SmsLink>
      ) : (
        <a href={`sms:${digits}`} className="contact-btn bg-brand-50 text-brand-700 hover:bg-brand-100" aria-label={`${who}문자`}>
          <MessageIcon />
          문자
        </a>
      )}
    </>
  )
  // ✏️ 정기 개선 2026-12-23 16:35: 번호를 누르면 복사 + '✓ 번호를 복사했어요' (글자 모양·크기는 그대로)
  //   예전: <span className="text-sm whitespace-nowrap text-sub tabular-nums">{phoneFmt(digits)}</span>
  const number = showNumber && <CopyPhone digits={digits} text={phoneFmt(digits)} />
  return stack ? (
    <span className="inline-flex flex-col items-start gap-1" data-contact-stack>
      {number}
      <span className="flex flex-nowrap items-center gap-1.5">{buttons}</span>
    </span>
  ) : (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {number}
      {buttons}
    </span>
  )
}
