// 정기 개선 2026-12-30 09:35 새 파일
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/** 크게 쓴 서명: 그린 캔버스 + 글씨가 있는 자리(CSS px) + 화면 배율 + 그린 길이 */
export type BigInk = { canvas: HTMLCanvasElement; box: { x: number; y: number; w: number; h: number }; ratio: number; ink: number }

/**
 * 서명란이 작아 휴대폰에서 쓰기 힘들 때: 화면 아래에서 올라오는 넓은 칸에 크게 쓰고 '옮기기'
 * - 글씨가 있는 자리만 잘라서 원래 서명란에 맞춰 넣음 (SignaturePad가 받아서 그대로 제출 이미지로)
 * - 회색 막 0.15초에 나타남 · 칸이 0.25초에 올라옴 (움직임 줄이기면 바로)
 * - 닫기/Esc로 닫음 · 열리면 '닫기'에 포커스, 닫히면 연 버튼으로 돌아감 (SignaturePad 쪽)
 * - 화면이 돌아가 칸 크기가 바뀌면 글씨가 어긋나지 않게 비우고 다시 쓰라고 알려 줌
 */
export default function BigSign({ minInk, onClose, onDone }: { minInk: number; onClose: () => void; onDone: (b: BigInk) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const ink = useRef(0)
  const box = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const [state, setState] = useState<'empty' | 'short' | 'ok'>('empty')
  const [active, setActive] = useState(false)
  const [turned, setTurned] = useState(false)
  const size = useRef({ w: 0, h: 0 })

  const setup = () => {
    const c = ref.current
    if (!c) return
    const ratio = window.devicePixelRatio || 1
    const r = c.getBoundingClientRect()
    size.current = { w: r.width, h: r.height }
    c.width = r.width * ratio
    c.height = r.height * ratio
    const ctx = c.getContext('2d')!
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#111'
    ink.current = 0
    box.current = null
  }

  useEffect(() => {
    setup()
    closeRef.current?.focus()
    const body = document.body
    const before = body.style.overflow
    body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    // 화면이 돌아가 칸 크기가 바뀌면: 쓴 게 있으면 비우고 알림 (그대로 두면 손가락과 글씨 자리가 어긋남)
    const onResize = () => {
      const c = ref.current
      if (!c) return
      const r = c.getBoundingClientRect()
      if (Math.abs(r.width - size.current.w) < 2 && Math.abs(r.height - size.current.h) < 2) return
      const had = ink.current > 0
      setup()
      setState('empty')
      setTurned(had)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      body.style.overflow = before
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const grow = (p: { x: number; y: number }) => {
    const b = box.current
    box.current = b ? { x0: Math.min(b.x0, p.x), y0: Math.min(b.y0, p.y), x1: Math.max(b.x1, p.x), y1: Math.max(b.y1, p.y) } : { x0: p.x, y0: p.y, x1: p.x, y1: p.y }
  }

  const clear = () => {
    const c = ref.current
    if (!c) return
    c.getContext('2d')!.clearRect(0, 0, size.current.w, size.current.h)
    ink.current = 0
    box.current = null
    setState('empty')
  }

  const done = () => {
    const c = ref.current
    const b = box.current
    if (!c || !b || ink.current < minInk) return
    const m = 6 // 선 두께만큼 여유
    const x = Math.max(0, b.x0 - m)
    const y = Math.max(0, b.y0 - m)
    const w = Math.min(size.current.w, b.x1 + m) - x
    const h = Math.min(size.current.h, b.y1 + m) - y
    onDone({ canvas: c, box: { x, y, w, h }, ratio: window.devicePixelRatio || 1, ink: ink.current })
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="크게 서명하기"
      data-sign-big
      className="no-print fixed inset-0 z-[80] flex flex-col bg-black/45 animate-[pt-fade_0.15s_ease-out_both] motion-reduce:animate-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        data-sign-big-sheet
        className="mt-auto flex w-full flex-col gap-3 rounded-t-3xl bg-white px-4 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl animate-[slide-up_0.25s_var(--ease-spring)_both] motion-reduce:animate-none sm:m-auto sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">크게 서명하기</h2>
          <button ref={closeRef} type="button" className="btn-gray btn-sm" onClick={onClose} data-sign-big-close>
            닫기
          </button>
        </div>
        <p className="text-sm text-mute landscape:max-md:hidden">손가락으로 이름을 크게 써 주세요. 다 쓰면 서명란에 옮겨 드려요.</p>
        <div className="relative">
          <canvas
            ref={ref}
            data-sign-big-pad
            className={`h-[min(52vh,420px)] w-full touch-none rounded-2xl border-2 bg-white transition-colors duration-200 landscape:max-md:h-[46vh] ${
              active ? 'border-solid border-brand-400' : state === 'short' ? 'border-dashed border-amber-400' : 'border-dashed border-line'
            }`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              drawing.current = true
              setActive(true)
              setTurned(false)
              const ctx = e.currentTarget.getContext('2d')!
              const p = point(e)
              last.current = p
              grow(p)
              ctx.beginPath()
              ctx.moveTo(p.x, p.y)
              ctx.lineTo(p.x + 0.1, p.y + 0.1)
              ctx.stroke()
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return
              const ctx = e.currentTarget.getContext('2d')!
              const p = point(e)
              if (last.current) ink.current += Math.hypot(p.x - last.current.x, p.y - last.current.y)
              last.current = p
              grow(p)
              ctx.lineTo(p.x, p.y)
              ctx.stroke()
            }}
            onPointerUp={() => {
              if (!drawing.current) return
              drawing.current = false
              last.current = null
              setActive(false)
              setState(ink.current < minInk ? 'short' : 'ok')
            }}
            onPointerCancel={() => {
              drawing.current = false
              last.current = null
              setActive(false)
            }}
          />
          {state === 'empty' && (
            <span className="pointer-events-none absolute inset-0 grid place-items-center px-4 text-center text-mute">
              {turned ? '화면이 돌아가서 지웠어요. 다시 써 주세요' : '여기에 크게 서명해 주세요'}
            </span>
          )}
        </div>
        {state === 'short' && (
          <p className="animate-pop text-sm font-semibold text-amber-700 [animation-duration:250ms] motion-reduce:animate-none" role="status" data-sign-big-short>
            조금 더 길게 이름을 써 주세요
          </p>
        )}
        <p className="text-[13px] text-mute landscape:hidden">📱 휴대폰을 가로로 돌리면 더 넓게 쓸 수 있어요</p>
        <div className="flex gap-2">
          <button type="button" className="btn-gray flex-1" onClick={clear} disabled={state === 'empty'} data-sign-big-clear>
            지우기
          </button>
          <button type="button" className="btn-primary flex-[2]" onClick={done} disabled={state !== 'ok'} data-sign-big-done>
            다 썼어요 · 옮기기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
