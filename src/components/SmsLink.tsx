// ✏️ 정기 개선 2026-12-31 15:35 새 파일
// 한 사람에게 보내는 '문자' 버튼 — 첫 줄([회사 · 공고] …)을 채운 채로 문자 앱을 엶 + 누른 뒤 안내
// ContactButtons에 smsBody를 넘긴 곳에서만 씀 (안 넘긴 곳은 예전 그대로 sms:번호 링크)
'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { phoneFmt } from '@/lib/format'

export default function SmsLink({
  digits,
  body,
  className,
  label,
  children,
}: {
  digits: string
  body: string
  className: string
  label: string
  children: React.ReactNode
}) {
  const [ios, setIos] = useState(false)
  // desk: 컴퓨터(손가락 화면 아님)라 번호와 글을 복사함 · at: 다시 눌러도 새로 뜨게
  const [sent, setSent] = useState<{ desk: boolean; at: number } | null>(null)
  // 아이폰은 받는 사람과 글을 sms:/open?addresses=…&body=로 받음 (여러 명 문자 GroupContact와 같은 방식)
  useEffect(() => {
    const ua = navigator.userAgent
    setIos(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))
  }, [])
  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(null), 2400)
    return () => clearTimeout(id)
  }, [sent])
  const q = encodeURIComponent(body)
  const href = ios ? `sms:/open?addresses=${digits}&body=${q}` : `sms:${digits}?body=${q}`
  const onClick = () => {
    const desk = !matchMedia('(pointer: coarse)').matches
    if (desk) navigator.clipboard?.writeText(`${phoneFmt(digits)}\n${body.trim()}`).catch(() => {})
    setSent({ desk, at: Date.now() })
  }
  return (
    <>
      <a href={href} className={className} aria-label={label} onClick={onClick} data-sms-body>
        {children}
      </a>
      {sent &&
        createPortal(
          <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+96px)] z-50 flex justify-center px-4">
            <p
              key={sent.at}
              role="status"
              data-sms-one-ack={sent.desk ? 'copy' : 'sms'}
              className="max-w-full animate-[rise_0.2s_ease-out_both] rounded-full bg-ink px-4 py-2 text-center text-[13px] font-semibold text-bg shadow-lift motion-reduce:animate-none"
            >
              {sent.desk ? '📋 번호와 글을 복사했어요 · 휴대폰 문자에 붙여 넣으세요' : '💬 문자 앱을 열었어요 · 공고 이름을 넣었어요'}
            </p>
          </div>,
          document.body,
        )}
    </>
  )
}
