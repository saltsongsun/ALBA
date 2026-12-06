'use client'

/**
 * ✏️ 정기 개선 2026-12-06 08:35 (새로 만든 파일 · 예전: 없음)
 * 주·달 고르기 칸을 손가락으로 옆으로 밀면 지난/다음으로 넘어감 (주간 근무 · 정산·신고 화면)
 * - 오른쪽으로 밀면 지난(‹), 왼쪽으로 밀면 다음(›) · 가운데 날짜가 손가락을 살짝 따라옴 (저항 있게, 최대 48px)
 * - 넘어갈 만큼 밀면 그쪽 화살표 칸이 파랗게 · 덜 밀고 놓으면 0.2초에 제자리로
 * - 위아래로 움직이면 그대로 화면이 스크롤됨 (옆으로 확실히 밀 때만 반응) · 화면 가장자리(뒤로 가기 손짓)에서 시작하면 무시
 * - 두 손가락으로 벌리면 확대는 그대로 (밀기는 멈춤)
 * - 화살표 칸에 초점이 있을 때 ← → 키로도 넘김
 * - 움직임 줄이기: 날짜가 따라오지 않고 넘기기만 (색 표시는 그대로)
 * 기존 화살표·날짜 버튼은 그대로 두고, 밀었을 때 그 버튼을 대신 눌러 줌
 */
import { useEffect, useRef } from 'react'

const LOCK = 10 // 이만큼 움직이면 방향을 정함
const GO = 56 // 이만큼 밀면 넘어감
const MAX = 48 // 날짜가 따라오는 최대 거리
const EDGE = 20 // 화면 가장자리 (뒤로 가기 손짓)

export function SwipePeriod({ prev, next, label, children }: { prev: string; next: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)
    let sx = 0
    let sy = 0
    let axis: 'x' | 'y' | null = null
    let active = false
    let swipedAt = 0
    let cur: 'prev' | 'next' | null = null

    const paint = (dx: number) => {
      const el = q(label)
      const want: typeof cur = dx >= GO ? 'prev' : dx <= -GO ? 'next' : null
      if (want !== cur) {
        q(prev)?.removeAttribute('data-swipe-armed')
        q(next)?.removeAttribute('data-swipe-armed')
        if (want) q(want === 'prev' ? prev : next)?.setAttribute('data-swipe-armed', '')
        cur = want
      }
      if (!el || reduce.matches) return
      const d = Math.sign(dx) * Math.min(MAX, Math.abs(dx) * 0.5)
      el.style.transition = 'none'
      el.style.translate = `${d}px 0`
      el.style.opacity = String(1 - Math.min(0.5, Math.abs(d) / MAX / 2))
    }
    const settle = (go: 'prev' | 'next' | null) => {
      const el = q(label)
      q(prev)?.removeAttribute('data-swipe-armed')
      q(next)?.removeAttribute('data-swipe-armed')
      cur = null
      if (el) {
        el.style.transition = reduce.matches ? 'none' : 'translate 0.2s ease-out, opacity 0.2s ease-out'
        el.style.translate = go && !reduce.matches ? `${go === 'prev' ? MAX : -MAX}px 0` : ''
        el.style.opacity = go ? '0.4' : ''
        // 새 주·달이 오면 날짜 칸이 새로 그려짐 · 늦어지면 1.5초 뒤 제자리로
        if (go) window.setTimeout(() => el.isConnected && ((el.style.translate = ''), (el.style.opacity = '')), 1500)
      }
      if (go) {
        swipedAt = Date.now()
        q(go === 'prev' ? prev : next)?.click()
      }
    }

    const onStart = (e: TouchEvent) => {
      // 밀던 중에 두 번째 손가락이 닿으면 날짜·파란 표시를 제자리로 (확대로 바뀜)
      if (active && axis === 'x') settle(null)
      const t = e.touches[0]
      active = e.touches.length === 1 && t.clientX > EDGE && t.clientX < window.innerWidth - EDGE
      axis = null
      sx = t?.clientX ?? 0
      sy = t?.clientY ?? 0
    }
    const onMove = (e: TouchEvent) => {
      if (!active) return
      // 두 손가락(확대)이 되면 밀기는 그만 · 확대는 그대로 됨
      if (e.touches.length > 1) return onCancel()
      const t = e.touches[0]
      const dx = t.clientX - sx
      const dy = t.clientY - sy
      if (!axis) {
        if (Math.abs(dx) < LOCK && Math.abs(dy) < LOCK) return
        axis = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y'
      }
      if (axis !== 'x') return
      if (e.cancelable) e.preventDefault()
      paint(dx)
    }
    const onEnd = (e: TouchEvent) => {
      if (!active) return
      active = false
      if (axis !== 'x') return
      const dx = (e.changedTouches[0]?.clientX ?? sx) - sx
      settle(dx >= GO ? 'prev' : dx <= -GO ? 'next' : null)
    }
    const onCancel = () => {
      if (active && axis === 'x') settle(null)
      active = false
    }
    // 밀고 손을 뗀 자리의 버튼이 한 번 더 눌리지 않게
    const onClick = (e: MouseEvent) => {
      if (Date.now() - swipedAt < 400 && e.isTrusted) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      q(e.key === 'ArrowLeft' ? prev : next)?.click()
    }

    box.addEventListener('touchstart', onStart, { passive: true })
    box.addEventListener('touchmove', onMove, { passive: false })
    box.addEventListener('touchend', onEnd, { passive: true })
    box.addEventListener('touchcancel', onCancel, { passive: true })
    box.addEventListener('click', onClick, true)
    box.addEventListener('keydown', onKey)
    return () => {
      box.removeEventListener('touchstart', onStart)
      box.removeEventListener('touchmove', onMove)
      box.removeEventListener('touchend', onEnd)
      box.removeEventListener('touchcancel', onCancel)
      box.removeEventListener('click', onClick, true)
      box.removeEventListener('keydown', onKey)
    }
  }, [prev, next, label])

  return (
    <div ref={ref} className="touch-pan-y touch-pinch-zoom" data-swipe-period>
      {children}
    </div>
  )
}
