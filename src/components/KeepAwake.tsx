'use client'

// ✏️ 정기 개선 2026-12-29 11:35: 새 파일 — 출석 체크 '화면 켜두기' 켜기/끄기 줄
//   (예전: 현장 입구에서 휴대폰으로 출석을 받다 보면 30초쯤 뒤 화면이 저절로 꺼져, 사람이 올 때마다 잠금을 다시 풀어야 했음)
//   긴급 투입 QR '크게 띄우기'(QrBig)의 화면 켜 두기와 같은 방식 · 서버·기록은 건드리지 않음 (이 휴대폰 화면만)
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

type Lock = { release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void }
type WakeLock = { request: (t: 'screen') => Promise<Lock> }
const wakeLockOf = () => (typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { wakeLock?: WakeLock }).wakeLock)
const noSubscribe = () => () => {}
/** 이 탭에서 켜 둔 것을 기억하는 칸 (다른 날짜·새로 불러와도 다시 켬 · 탭을 닫으면 잊음) */
const KEY = 'roll-keep-awake'

/**
 * 출석 체크하는 동안 휴대폰 화면이 꺼지지 않게 하는 줄 (오른쪽 스위치 · 줄 어디를 눌러도 됨).
 * - 화면 켜 두기가 되는 휴대폰(브라우저)에서만 보임 · 안 되면 아무것도 안 그림
 * - 다른 앱에 갔다 오면 휴대폰이 풀어 버리므로 다시 켬 · 이 화면을 떠나면 저절로 풀림 (배터리)
 * - 켜기에 실패하면 '이 휴대폰에서는 … 안 돼요'를 3초 보여 주고 꺼진 상태로 돌아감
 * - 스위치 손잡이 0.2초 미끄러짐 · 글자 0.25초 톡 (누른 뒤에만) · 움직임 줄이기면 바로 바뀜
 */
export default function KeepAwake() {
  const can = useSyncExternalStore(noSubscribe, () => !!wakeLockOf(), () => false)
  const [want, setWant] = useState(false)
  const [on, setOn] = useState(false)
  const [fail, setFail] = useState(false)
  const [tapped, setTapped] = useState(0)
  const lock = useRef<Lock | null>(null)

  // 이 탭에서 전에 켜 두었으면 다시 켬
  useEffect(() => {
    if (!can) return
    try {
      if (sessionStorage.getItem(KEY) === '1') setWant(true)
    } catch {}
  }, [can])

  useEffect(() => {
    if (!want) return
    let alive = true
    const get = () => {
      const wl = wakeLockOf()
      if (!wl || document.visibilityState !== 'visible' || lock.current) return
      wl.request('screen').then(
        (l) => {
          if (!alive) return void l.release().catch(() => {})
          lock.current = l
          setOn(true)
          l.addEventListener('release', () => {
            if (lock.current === l) lock.current = null
            setOn(false)
          })
        },
        () => {
          if (!alive) return
          setOn(false)
          setWant(false)
          setFail(true)
          try {
            sessionStorage.removeItem(KEY)
          } catch {}
        },
      )
    }
    get()
    const onVis = () => document.visibilityState === 'visible' && get()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVis)
      const l = lock.current
      lock.current = null
      l?.release().catch(() => {})
      setOn(false)
    }
  }, [want])

  useEffect(() => {
    if (!fail) return
    const t = setTimeout(() => setFail(false), 3000)
    return () => clearTimeout(t)
  }, [fail])

  if (!can) return null
  const toggle = () => {
    const next = !want
    setWant(next)
    setFail(false)
    setTapped((n) => n + 1)
    try {
      if (next) sessionStorage.setItem(KEY, '1')
      else sessionStorage.removeItem(KEY)
    } catch {}
  }
  const label = fail ? '이 휴대폰에서는 화면 켜두기가 안 돼요' : want ? (on ? '✓ 화면이 꺼지지 않아요' : '화면 켜는 중…') : '출석 받는 동안 화면 켜두기'
  const tone = fail ? 'text-rose-600' : want ? 'text-emerald-700' : 'text-sub'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={want}
      onClick={toggle}
      title={want ? '누르면 화면 켜두기를 꺼요' : '누르면 출석 체크하는 동안 휴대폰 화면이 꺼지지 않아요'}
      className="mt-2 flex w-full items-center justify-between gap-3 border-t border-brand-100 pt-2 text-left text-[13px]"
      data-keep-awake={fail ? 'fail' : want ? (on ? 'on' : 'wait') : 'off'}
    >
      <span
        key={`${tapped}-${fail}`}
        className={`min-w-0 truncate font-semibold transition-colors duration-200 motion-reduce:transition-none ${tone} ${tapped || fail ? 'animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none' : ''}`}
        data-keep-awake-label
      >
        {label}
      </span>
      <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${want ? 'bg-emerald-500' : 'bg-gray-300'}`}>
        <span
          className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-spring)] motion-reduce:transition-none ${want ? 'translate-x-4' : ''}`}
          data-keep-awake-knob
        />
      </span>
    </button>
  )
}
