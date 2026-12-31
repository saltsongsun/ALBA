'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * 휴대폰에서 공고 화면 아래에 떠 있는 지원 버튼. 지원 칸이 화면 아래쪽에 있어 바로 안 보이므로,
 * 누르면 지원 칸으로 내려가 반짝이고, 지원 칸이 보이는 동안에는 숨습니다.
 * (페이지 전환 애니메이션 영향을 받지 않도록 body에 바로 붙임)
 */
export default function StickyApply({
  targetId,
  title,
  summary,
  href,
  aboveTabs,
  note,
  cta = '지원하기',
  hrefLabel = '1분 가입하고 지원',
  live,
  noteMore, // ✏️ 정기 개선 2026-12-31 20:35: 새로 추가
}: {
  targetId: string
  title: string
  summary: string
  /** 비로그인: 가입 화면으로 */
  href?: string
  /** 로그인한 근무자는 아래 탭이 있으므로 그 위에 */
  aboveTabs: boolean
  /** 지원 전에 할 일이 있으면 공고 이름 대신 그 안내 (예: 얼굴 사진이 필요해요) */
  note?: string
  /** 버튼 글자 (지원 전에 할 일이 있으면 그 일로 — 눌렀는데 지원이 아니라 놀라지 않게) */
  cta?: string
  /** href가 있을 때 버튼 글자 (확정 뒤 서명이 남았으면 '서명하기') */
  hrefLabel?: string
  /** 오늘 근무가 곧 시작(soon · 주황 점)하거나 이미 시작(started · 초록 점이 숨쉬듯)했을 때 안내 앞 표시 */
  live?: 'soon' | 'started'
  /** ✏️ 정기 개선 2026-12-31 20:35 새로 추가: 안내 뒤에 붙는 말 중 아래 굵은 줄과 같은 뜻인 부분 (예: ' · 서명이 아직 남았어요')
   *  화면에는 안 보이고 읽어 주기(스크린 리더)에만 남김 — 360px에서 '…남았…'으로 잘리던 것 · 같은 말 두 번 없애기 (글자 자체는 그대로 이어 붙음) */
  noteMore?: string
}) {
  const [mounted, setMounted] = useState(false)
  const [targetVisible, setTargetVisible] = useState(false)

  useEffect(() => {
    setMounted(true)
    const el = document.getElementById(targetId)
    if (!el) return
    const io = new IntersectionObserver(([e]) => setTargetVisible(e.isIntersecting), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [targetId])

  if (!mounted) return null

  const goToForm = () => {
    const el = document.getElementById(targetId)
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' })
    if (!still) {
      el.animate([{ boxShadow: '0 0 0 0 rgba(37, 87, 232, 0.45)' }, { boxShadow: '0 0 0 14px rgba(37, 87, 232, 0)' }], { duration: 900, delay: 350, easing: 'ease-out' })
    }
  }

  return createPortal(
    // 지원 칸이 보이면 툭 사라지지 않고 아래로 스르륵 내려가며 숨음 (0.2초 · 다시 내리면 올라옴 · '움직임 줄이기'면 바로)
    <div
      className={`no-print fixed inset-x-0 z-20 px-3 pb-3 transition-[translate,opacity] duration-200 ease-out sm:hidden ${aboveTabs ? 'bottom-[var(--tabbar-space)]' : 'bottom-[env(safe-area-inset-bottom)]'} ${targetVisible ? 'pointer-events-none translate-y-full opacity-0' : ''}`}
      aria-hidden={targetVisible || undefined}
      inert={targetVisible || undefined}
      data-sticky-apply={targetVisible ? 'hidden' : 'shown'}
    >
      <div className="glass mx-auto flex max-w-md animate-slide-up items-center gap-3 rounded-[22px] p-2 pl-4">
        <div className="min-w-0 flex-1">
          {note ? (
            <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-amber-700" data-sticky-note>
              {live && (
                <span className="relative flex size-2 shrink-0" aria-hidden data-sticky-live={live}>
                  {live === 'started' && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60" />}
                  <span className={`relative size-2 rounded-full ${live === 'started' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                </span>
              )}
              {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap — 글자 크게 보기에서 '지원 전에 얼굴 사진 1장이 …'처럼 잘리지 않고 두 줄까지 */}
              <span className="min-w-0 truncate" data-lg-wrap>
                {note}
                {/* ✏️ 정기 개선 2026-12-31 20:35: 뒤쪽 같은 말은 화면에서만 숨김 (예전: {note} 한 덩어리로 다 보이다가 좁은 화면에서 잘림) */}
                {noteMore && <span className="sr-only" data-sticky-note-more>{noteMore}</span>}
              </span>
            </p>
          ) : (
            <p className="truncate text-xs text-mute">{title}</p>
          )}
          <p className="font-extrabold tracking-tight">{summary}</p>
        </div>
        {href ? (
          <Link href={href} className="btn-primary shrink-0 px-5" data-track={`공고 아래 바: ${hrefLabel}`}>
            {hrefLabel}
          </Link>
        ) : (
          <button type="button" onClick={goToForm} className={`btn-primary shrink-0 ${cta.length > 5 ? 'px-4' : 'px-6'}`} data-track={`공고 아래 바: ${cta}`}>
            {cta}
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
