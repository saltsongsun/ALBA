'use client'

/**
 * ✏️ 정기 개선 2026-12-29 13:35 (새로 만든 파일 · 예전: 없음)
 * '내 근무' 오늘 근무·다음 근무 카드의 현장 주소 한 줄 — 누르면 주소가 복사되고 '✓ 주소를 복사했어요'가 잠깐 뜸
 * - 택시 앱·다른 지도 앱·단체방에 주소를 붙여 넣을 때 공고를 다시 열어 길게 눌러 고르지 않아도 되게 (휴대폰 한 손으로)
 * - 한 줄로 줄여 보여 줌 (길면 … · 전체 주소는 title) · 오른쪽 '복사' 작은 칩 → 복사하면 1.6초 동안 '✓ 복사함' 초록
 * - 알림은 번호 복사(CopyPhone)와 같은 자리·모양 · 알림 0.2초 톡 · 칩 색 0.2초 · 움직임 줄이기면 톡·색 바뀜 없이 글자만
 * - 공고에 적힌 주소만 (카드에 이미 쓰는 그 공고 자료 · 새로 읽는 자료 없음)
 * - 누르는 동안 살짝 흐려짐 0.15초 (공고 제목 링크와 같음) · 카드 안쪽 폭 그대로 (옆으로 안 삐져나옴)
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/components/Icon'

export default function CopyAddr({ address, where }: { address: string; where: 'today' | 'next' }) {
  const [done, setDone] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = address
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setDone(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setDone(false), 1600)
  }
  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        title={address}
        aria-label={`현장 주소 복사: ${address}`}
        className="flex min-h-8 w-full min-w-0 items-center gap-1.5 rounded-lg text-left text-sm text-sub transition-opacity duration-150 outline-none focus-visible:ring-2 focus-visible:ring-brand-300 active:opacity-60 motion-reduce:transition-none"
        data-copy-addr={done ? 'done' : ''}
        data-copy-addr-where={where}
      >
        <Icon name="pin" className="shrink-0 text-mute" />
        <span className="min-w-0 flex-1 truncate" data-copy-addr-text>
          {address}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
            done ? 'bg-emerald-50 text-emerald-700' : 'bg-bg text-sub'
          }`}
          data-copy-addr-chip
        >
          {done ? (
            '✓ 복사함'
          ) : (
            <>
              <Icon name="copy" className="text-[11px]" /> 복사
            </>
          )}
        </span>
      </button>
      {done &&
        createPortal(
          <p
            role="status"
            data-copy-addr-toast
            className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-50 mx-auto w-fit max-w-[88vw] animate-pop rounded-full bg-ink/90 px-4 py-2 text-sm font-semibold text-white shadow-lg [animation-duration:200ms] motion-reduce:animate-none"
          >
            ✓ 주소를 복사했어요
          </p>,
          document.body,
        )}
    </>
  )
}
