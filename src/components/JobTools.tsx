'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Icon, { type IconName } from './Icon'

export type JobTool = { href: string; icon: IconName; label: string; tone?: 'rose' }

/** 같은 모양의 칸 (아이콘 위 · 글자 아래) */
const TILE = 'flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-bg px-1 py-2.5 text-xs font-semibold text-sub transition active:scale-95 hover:text-ink'

/**
 * 관리자 공고 화면의 도구 줄 (사용자 요청 2026-11-07 "여기 너무 지저분하다 디자인 정리해줘").
 * 단체방·시간 변경·긴급 QR·더보기를 같은 크기 칸 한 줄로 · 더보기를 누르면 칸 아래에 자주 안 쓰는 것(복사·모집·행사 취소·삭제)
 */
export default function JobTools({ tools, more }: { tools: JobTool[]; more: ReactNode }) {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  // 펼친 목록이 화면 아래(탭 바 뒤)에 가려지지 않게 보이는 곳까지 부드럽게 올림 (움직임 줄이기 설정이면 바로)
  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [open])
  // ✏️ 정기 개선 2027-01-01 12:35: 펼친 동안 Esc를 누르면 닫고 '더보기' 버튼으로 돌아감 (키보드·화면 읽기 · 새로 더함)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <div data-job-more data-open={open ? 'open' : undefined}>
      <div className="grid auto-cols-fr grid-flow-col gap-2" data-job-tools>
        {tools.map((t) => (
          <Link key={t.label} href={t.href} className={TILE}>
            <Icon name={t.icon} className={`text-lg ${t.tone === 'rose' ? 'text-rose-500' : 'text-ink'}`} />
            <span className="max-w-full truncate">{t.label}</span>
          </Link>
        ))}
        <button ref={toggle} type="button" className={`${TILE} ${open ? 'text-ink ring-1 ring-line' : ''}`} aria-expanded={open} onClick={() => setOpen((o) => !o)} data-more-toggle>
          {/* ✏️ 정기 개선 2027-01-01 12:35: 펼치면 점 세 개가 0.2초 동안 90도 돌아 세로로 (움직임 줄이기면 바로) · 예전: className="text-lg text-ink" · ref={toggle} 더함 */}
          <Icon name="more" className={`text-lg text-ink transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-90' : ''}`} />
          <span>더보기</span>
        </button>
      </div>
      {/* 접혀 있을 때는 자리도 차지하지 않게 (안의 버튼도 보이지 않음) */}
      <div ref={panel} hidden={!open} className="mt-2 scroll-mb-28 animate-pop" data-more-panel>
        {more}
      </div>
    </div>
  )
}
