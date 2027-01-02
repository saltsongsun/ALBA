'use client'

// ✏️ 정기 개선 2026-12-08 02:35: 새 파일 — 긴급 투입 QR '크게 띄우기' (예전: QR이 카드 안에 작게만 있어서, 휴대폰을 들어 여러 명에게 보여 줄 때 멀리서 잘 안 찍히고 화면이 저절로 꺼졌음)
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

const noSubscribe = () => () => {}

type Lock = { release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void }

/**
 * 누르면 화면 가득 QR (흰 바탕 · 0.25초 커지며 나타남 · 움직임 줄이기면 바로).
 * - 띄워 둔 동안 화면이 꺼지지 않게 (되는 휴대폰만 · 안 되면 아무 말 없음) · 다른 앱에 갔다 오면 다시 켬
 * - '합류 n명'은 10초마다 새로 받아 온 숫자 (새로 늘면 숫자가 톡)
 * - × · 뒤 화면 아무 데나가 아닌 '닫기'와 Esc로만 닫음 (찍는 사람 손가락에 닫히지 않게)
 * 화면 전환 효과(transform) 안에서는 fixed가 그 상자 기준이 되므로 body에 붙임
 */
// ✏️ 정기 개선 2027-01-02 16:35: kind='poster' 더함 — 공고 모음 '모집 QR' 화면에서도 같은 크게 띄우기 (라벨 '모집 QR' · 아래 칩은 '지금 모집 중 n개' · 여는 버튼은 흰 버튼 '크게 띄우기')
//   kind를 안 주면(긴급 투입 QR) 예전 그대로 · joined는 긴급 투입 QR만 씀
//   예전: export default function QrBig({ svg, title, sub, joined }: { svg: string; title: string; sub: string; joined: number }) {
export default function QrBig({
  svg,
  title,
  sub,
  joined = 0,
  kind = 'join',
  openCount = 0,
}: {
  svg: string
  title: string
  sub: string
  joined?: number
  kind?: 'join' | 'poster'
  openCount?: number
}) {
  const poster = kind === 'poster'
  const client = useSyncExternalStore(noSubscribe, () => true, () => false)
  const [open, setOpen] = useState(false)
  const [awake, setAwake] = useState(false)
  const lock = useRef<Lock | null>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const openBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    let alive = true
    const want = () => {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Lock> } }).wakeLock
      if (!wl || document.visibilityState !== 'visible' || lock.current) return
      wl.request('screen').then(
        (l) => {
          if (!alive) return void l.release().catch(() => {})
          lock.current = l
          setAwake(true)
          l.addEventListener('release', () => {
            if (lock.current === l) lock.current = null
            setAwake(false)
          })
        },
        () => setAwake(false),
      )
    }
    want()
    // 다른 앱에 갔다 오면 휴대폰이 화면 켜 두기를 풀어 버리므로 다시 켬
    const onVis = () => document.visibilityState === 'visible' && want()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('keydown', onKey)
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = 'hidden'
    closeBtn.current?.focus()
    const opener = openBtn.current
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('keydown', onKey)
      root.style.overflow = before
      const l = lock.current
      lock.current = null
      l?.release().catch(() => {})
      setAwake(false)
      opener?.focus()
    }
  }, [open])

  return (
    <>
      {/* ✏️ 정기 개선 2027-01-02 16:35: 모집 QR 화면은 '링크 복사 · QR 인쇄' 사이 흰 버튼 (큰 파란 버튼이 둘이 되지 않게) · 긴급 투입 QR은 아래 예전 버튼 그대로 */}
      {poster ? (
        <button ref={openBtn} type="button" onClick={() => setOpen(true)} className="btn-white no-print gap-1" data-qr-big-open data-poster-big>
          <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
          </svg>
          크게 띄우기
        </button>
      ) : (
      <button ref={openBtn} type="button" onClick={() => setOpen(true)} className="btn-primary no-print w-full" data-qr-big-open>
        <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
        </svg>
        크게 띄우기 · 여러 명에게 보여 주기
      </button>
      )}
      {client &&
        open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${poster ? '모집 QR' : '긴급 투입 QR'} · ${title}`} // ✏️ 정기 개선 2027-01-02 16:35 (예전: {`긴급 투입 QR · ${title}`})
            className="no-print fixed inset-0 z-[70] flex animate-[pt-fade_0.15s_ease-out_both] flex-col bg-white px-[max(16px,env(safe-area-inset-left))] pt-[max(12px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))] text-[#191f28] motion-reduce:animate-none"
            data-qr-big
            data-qr-awake={awake ? '1' : '0'}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 pt-1">
                {/* ✏️ 정기 개선 2027-01-02 16:35: 모집 QR은 파란 '모집 QR' (예전 그대로: 긴급 투입 QR 빨간 글) */}
                {poster ? <p className="text-xs font-bold text-brand-600">모집 QR</p> : <p className="text-xs font-bold text-rose-600">긴급 투입 QR</p>}
                <p className="truncate text-base font-extrabold" data-qr-big-title>
                  {title}
                </p>
                <p className="truncate text-xs text-[#6b7684]">{sub}</p>
              </div>
              <button
                ref={closeBtn}
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-10 shrink-0 place-items-center rounded-xl bg-[#f2f4f6] px-3.5 text-sm font-bold transition active:scale-95"
                data-qr-big-close
              >
                닫기
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
              {/* 라이브러리가 만든 SVG(QR 무늬)만 그대로 넣음 (카드 안 QR과 같은 것) */}
              <div
                className="aspect-square w-[min(100%,calc(100dvh-15rem),32rem)] animate-[pop_0.25s_var(--ease-spring)_both] [&_svg]:h-full [&_svg]:w-full motion-reduce:animate-none"
                data-qr-big-code
                dangerouslySetInnerHTML={{ __html: svg }}
              />
              <p className="text-center text-lg font-extrabold">휴대폰 카메라로 찍어 주세요</p>
              <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
                {/* ✏️ 정기 개선 2027-01-02 16:35: 모집 QR은 '지금 모집 중 n개' (0개면 주황 '지금은 모집 중인 공고가 없어요') — 긴급 투입 QR은 아래 '오늘 합류' 그대로 */}
                {poster ? (
                  openCount > 0 ? (
                    <span className="rounded-full bg-[#f2f4f6] px-3 py-1 font-bold" data-poster-big-open={openCount}>
                      지금 모집 중 <b className="text-emerald-700">{openCount}</b>개
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-800" data-poster-big-open="0">
                      지금은 모집 중인 공고가 없어요
                    </span>
                  )
                ) : (
                <span className="rounded-full bg-[#f2f4f6] px-3 py-1 font-bold" data-qr-big-joined={joined}>
                  오늘 합류{' '}
                  <b key={joined} className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] text-emerald-700 motion-reduce:animate-none">
                    {joined}
                  </b>
                  명
                </span>
                )}
                {awake && (
                  <span className="animate-[pop_0.2s_var(--ease-spring)_both] text-xs font-semibold text-[#6b7684] motion-reduce:animate-none" data-qr-big-awake>
                    ☀︎ 화면이 꺼지지 않게 켜 뒀어요
                  </span>
                )}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
