'use client'

import { useEffect, useState } from 'react'
// ✏️ 정기 개선 2026-12-31 14:35 (새로 추가): 누른 뒤 안내 토스트를 화면 아래에 (부모 글자에 섞이지 않게 body에)
import { createPortal } from 'react-dom'
import { phoneFmt } from '@/lib/format'
import { CopyButton } from './ui'

/** 여러 명에게 한 번에 문자 (휴대폰 문자 앱이 받는 사람을 채운 채로 열림) + 번호 전체 복사 (copy=false면 문자 버튼만) */
export function GroupContact({
  phones,
  label,
  body,
  copy = true,
  className = 'btn-soft btn-sm',
  copyClassName,
  ack = false,
}: {
  phones: (string | null | undefined)[]
  label: string
  body?: string
  copy?: boolean
  className?: string
  /** 번호 복사 버튼 모양 (카드 밖, 화면 바탕 위에 놓일 땐 'btn-white btn-sm') */
  copyClassName?: string
  /** ✏️ 정기 개선 2026-12-31 14:35 (새로 추가): 누르면 '문자 앱을 열었어요 · 받는 사람 n명' 2.4초 · 컴퓨터(손가락 화면 아님)는 번호를 복사하고 그렇게 알림 */
  ack?: boolean
}) {
  const list = [...new Set(phones.map((p) => (p ?? '').replace(/\D/g, '')).filter((p) => p.length >= 9))]
  const [ios, setIos] = useState(false)
  // ✏️ 정기 개선 2026-12-31 14:35 (새로 추가): 누른 뒤 안내 (n: 받는 사람 수 · desk: 컴퓨터라 번호를 복사함 · at: 다시 눌러도 새로 뜨게)
  const [sent, setSent] = useState<{ n: number; desk: boolean; at: number } | null>(null)
  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(null), 2400)
    return () => clearTimeout(id)
  }, [sent])
  // 아이폰은 여러 명을 addresses=로 받음 (iPadOS는 Mac처럼 보이므로 터치 여부로 구분)
  useEffect(() => {
    const ua = navigator.userAgent
    setIos(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))
  }, [])
  if (!list.length) return null
  const q = body ? encodeURIComponent(body) : ''
  const href = ios
    ? `sms:/open?addresses=${list.join(',')}${q ? `&body=${q}` : ''}`
    : `sms:${list.join(',')}${q ? `?body=${q}` : ''}`
  // ✏️ 정기 개선 2026-12-31 14:35: ack면 누른 뒤 안내 (예전: 링크만 · 컴퓨터에선 눌러도 아무 일 없는 것처럼 보였음)
  const onAck = () => {
    const desk = !matchMedia('(pointer: coarse)').matches
    if (desk) navigator.clipboard?.writeText(list.map(phoneFmt).join(', ')).catch(() => {})
    setSent({ n: list.length, desk, at: Date.now() })
  }
  const toast =
    ack && sent
      ? createPortal(
          <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+96px)] z-50 flex justify-center px-4">
            <p key={sent.at} role="status" data-sms-ack={sent.desk ? 'copy' : 'sms'} className="max-w-full animate-[rise_0.2s_ease-out_both] rounded-full bg-ink px-4 py-2 text-center text-[13px] font-semibold text-bg shadow-lift motion-reduce:animate-none">
              {sent.desk ? `📋 번호 ${sent.n}개를 복사했어요 · 휴대폰 문자에 붙여 넣으세요` : `💬 문자 앱을 열었어요 · 받는 사람 ${sent.n}명`}
            </p>
          </div>,
          document.body,
        )
      : null
  const sms = (
    <a href={href} className={className} onClick={ack ? onAck : undefined}>
      {label}
    </a>
  )
  // ✏️ 정기 개선 2026-12-31 14:35: 안내 토스트를 함께 (예전: if (!copy) return sms)
  if (!copy)
    return (
      <>
        {sms}
        {toast}
      </>
    )
  return (
    <div className="flex flex-wrap gap-2">
      {sms}
      <CopyButton text={list.map(phoneFmt).join(', ')} label={`번호 ${list.length}개 복사`} {...(copyClassName ? { className: copyClassName } : {})} />
      {/* ✏️ 정기 개선 2026-12-31 14:35 (새로 추가): 누른 뒤 안내 (body로 나가서 이 줄 글자·크기는 그대로) */}
      {toast}
    </div>
  )
}
