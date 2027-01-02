'use client'

import HolderHint from './HolderHint'
import AddrHint from './AddrHint' // ✏️ 정기 개선 2026-12-30 13:35: 주소에 번지가 없으면 한 줄 (새 파일)
import UnsavedBar from '@/components/UnsavedBar'
import { useActionState, useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { createPortal } from 'react-dom'
import {
  changePin,
  clockIn,
  clockOut,
  closeForgotten,
  notifyLate,
  requestClockIn,
  requestFix,
  requestFullTime,
  signDocument,
  undoClockOut, // ✏️ 사용자 요청 2026-12-12: 잘못 누른 근무 종료 되돌리기
  updateProfile,
  withdraw,
  type ClockResult,
} from '@/app/actions/worker'
import { UNDO_OUT_MIN } from '@/lib/undoOut' // ✏️ 사용자 요청 2026-12-12
import { BANKS } from '@/lib/privacy'
import { fixTime } from '@/lib/signals'
import { kstDate, kstTime, minutesText } from '@/lib/time'
import { distText, walkMin } from '@/lib/coords' // ✏️ 정기 개선 2026-12-16 02:35: 위치에 막혔을 때 '걸어서 약 n분' · ✏️ 14:35: distText 추가 (예전: walkMin만)
import AccountDigits from './AccountDigits'
import BankGuess from './BankGuess' // ✏️ 정기 개선 2026-12-12 01:35
import Icon from './Icon'
import Link from 'next/link' // ✏️ SeenLine (정기 개선 2026-11-26 19:35)
import { onAccountPaste } from './accountPaste'
import { onPhoneInput, phoneShown } from './phoneTyping'
import Fold from './Fold'
import BigSign, { type BigInk } from './BigSign' // ✏️ 정기 개선 2026-12-30 09:35: 서명란 '크게 쓰기' (새로 추가)
import { FormMessage, haptic, keepInputs, SubmitButton } from './ui'
import OpenWorkJump from './OpenWorkJump' // ✏️ 정기 개선 2027-01-02 06:35 (새로 추가): 출근이 막혔을 때 종료할 근무로
import PinChangeFields from './PinChangeFields' // ✏️ 정기 개선 2027-01-02 21:35 (새로 추가): 비밀번호 변경 칸 미리 확인·칸 상태
import WithdrawFields from './WithdrawFields' // ✏️ 정기 개선 2027-01-02 22:35 (새로 추가): 회원 탈퇴 칸 남은 근무 안내·미리 확인
import type { WithdrawLeft } from '@/lib/withdrawLeft' // ✏️ 정기 개선 2027-01-02 22:35 (새로 추가)
import type { BreakAt } from '@/lib/breakAt' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 쉬는 시간 칸

type GeoProblem = 'denied' | 'failed'

// ✏️ 정기 개선 2027-01-01 17:35 (새로 더함): 출퇴근 버튼이 기다리는 단계 글자 · 위치 찾기 최대 시간 (버튼 차오름 막대와 같게)
const LOCATING = '위치 확인 중…'
const RECORDING = '기록 중…'
const GEO_TIMEOUT = 10_000

/**
 * ✏️ 정기 개선 2027-01-01 17:35 (새로 더함): 근무 시작·종료를 누르고 기다리는 동안 버튼 아래 한 줄
 * - 위치 찾는 중: '📍 현장 위치를 찾는 중이에요 · 최대 10초' → 3초가 지나면 '실내라면 창가나 입구 쪽에서 잠시만요'
 * - 기록 중: '기록하는 중이에요 · 화면을 닫지 마세요' (다 되기 전에 앱을 닫아 기록이 안 남는 일을 막음)
 * 글이 바뀔 때 0.2초 톡 · 움직임 줄이기면 없음 · role=status가 아닌 aria-live (기존 결과 줄과 섞이지 않게)
 */
function ClockWait({ step }: { step: string }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (step !== LOCATING) return
    const t = setTimeout(() => setSlow(true), 3000)
    return () => clearTimeout(t)
  }, [step])
  const locating = step === LOCATING
  return (
    <p aria-live="polite" data-clock-wait={locating ? (slow ? 'slow' : 'locate') : 'record'} className="text-center text-xs font-semibold text-sub">
      <span key={locating ? String(slow) : 'r'} className="inline-block animate-pop [animation-duration:200ms] motion-reduce:animate-none">
        {locating ? (slow ? '실내라면 창가나 입구 쪽에서 잠시만요' : '📍 현장 위치를 찾는 중이에요 · 최대 10초') : '기록하는 중이에요 · 화면을 닫지 마세요'}
      </span>
    </p>
  )
}

/**
 * 현재 위치. 못 얻으면 권한이 꺼진 것(denied)인지 잡지 못한 것(failed)인지 함께 알려 줌
 * ✏️ 정기 개선 2026-12-16 02:35: acc(위치 오차 m)도 함께 — 화면 안내에만 씀 (서버로 보내지 않음) · 예전: pos·problem만
 */
function getPosition(): Promise<{ pos: { lat: number; lng: number } | null; problem: GeoProblem | null; acc: number | null }> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve({ pos: null, problem: 'failed', acc: null })
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ pos: { lat: p.coords.latitude, lng: p.coords.longitude }, problem: null, acc: Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy) : null }),
      (e) => resolve({ pos: null, problem: e.code === 1 ? 'denied' : 'failed', acc: null }),
      { enableHighAccuracy: true, timeout: GEO_TIMEOUT, maximumAge: 60_000 }, // ✏️ 정기 개선 2027-01-01 17:35: 같은 10초를 상수로 (예전: timeout: 10_000)
    )
  })
}

/** 위치를 못 쓸 때: 지금 쓰는 휴대폰·브라우저에 맞춰 위치를 켜는 방법 */
function LocationHelp({ problem, required, quiet = false }: { problem: GeoProblem; required: boolean; quiet?: boolean }) {
  const [env, setEnv] = useState<'kakao' | 'ios' | 'android' | 'other'>('other')
  useEffect(() => {
    const ua = navigator.userAgent
    setEnv(/KAKAOTALK/i.test(ua) ? 'kakao' : /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'other')
  }, [])
  return (
    <div role="status" className="animate-pop space-y-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-bold">📍 {problem === 'denied' ? '위치 권한이 꺼져 있어요' : '위치를 찾지 못했어요'}</p>
      {/* 위에 같은 말(오류)이 이미 떠 있으면 되풀이하지 않음 */}
      {!quiet && <p>{required ? '이 행사는 현장에서만 근무 시작을 누를 수 있어요.' : '위치 없이도 기록되지만, 켜 두면 현장 확인이 정확해요.'}</p>}
      {problem === 'failed' ? (
        <p>건물 밖이나 창가에서 잠시 뒤 다시 눌러 주세요. 휴대폰 설정에서 위치(GPS)가 켜져 있는지도 확인해 주세요.</p>
      ) : env === 'kakao' ? (
        <>
          <p>카카오톡 안에서는 위치를 쓰지 못할 수 있어요. 기본 브라우저로 열어서 눌러 주세요.</p>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => (location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`)}
          >
            기본 브라우저로 열기
          </button>
        </>
      ) : env === 'ios' ? (
        <ol className="list-decimal space-y-0.5 pl-5">
          <li>설정 앱 → 개인정보 보호 및 보안 → 위치 서비스 켜기</li>
          <li>같은 화면 아래 Safari 웹사이트 → ‘앱을 사용하는 동안’</li>
          <li>이 화면으로 돌아와 다시 누르고, 위치 허용을 눌러 주세요</li>
        </ol>
      ) : env === 'android' ? (
        <ol className="list-decimal space-y-0.5 pl-5">
          <li>주소창 왼쪽 아이콘(자물쇠·ⓘ) → 권한 → 위치 ‘허용’</li>
          <li>화면 위에서 아래로 내려 ‘위치’가 켜져 있는지 확인</li>
          <li>이 화면으로 돌아와 다시 눌러 주세요</li>
        </ol>
      ) : (
        <p>브라우저 주소창의 사이트 설정에서 위치를 ‘허용’으로 바꾼 뒤 다시 눌러 주세요.</p>
      )}
    </div>
  )
}

/** ✏️ 정기 개선 2026-12-16 02:35 (새로 추가): 거리 글자 — 1km 미만은 m, 넘으면 km (10km 미만은 소수 한 자리) */
const meters = (m: number) => (m < 1000 ? `${m.toLocaleString()}m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)}km`)

/**
 * ✏️ 정기 개선 2026-12-16 02:35 (새로 추가): 현장 위치 확인에 '멀어서' 막혔을 때 — 행사장까지 거리 막대 + 다음에 할 일 한 줄
 * 막대: 왼쪽 초록 칸이 행사장 허용 반경 · 빨간 점이 지금 잡힌 내 위치 (반경 끝에서 제자리까지 0.25초에 미끄러짐 · 움직임 줄이기면 바로)
 * 한 줄: 위치 오차가 남은 거리보다 크면 → 창가·건물 밖에서 다시 / 300m 안 → 'n m만 더 가면 돼요' / 3km 안 → '걸어서 약 n분 거리예요' / 더 멀면 → 'n km 더 가야 해요' + 길찾기
 * 예전: 빨간 글 '행사장에서 약 1,234m 떨어져 있어요…' 한 줄만 (그 글은 위에 그대로)
 */
function GpsGauge({ dist, radius, acc, routeHref }: { dist: number; radius: number; acc: number | null; routeHref?: string | null }) {
  const [on, setOn] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(true))
    // 아래 탭 줄에 가려 있으면 막대가 보이는 만큼만 살짝 올림 (위 버튼·빨간 글은 화면에 남게 · 움직임 줄이기면 바로)
    // 글꼴·줄 높이가 자리 잡은 뒤 잼 · 톡(크기) 효과 중이어도 가운데 기준으로 실제 높이를 씀
    const s = window.setTimeout(() => {
      const el = box.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const mid = (r.top + r.bottom) / 2
      const [top, bottom] = [mid - el.offsetHeight / 2, mid + el.offsetHeight / 2]
      const floor = document.querySelector('[data-bottom-nav]')?.getBoundingClientRect().top ?? window.innerHeight
      const over = bottom + 12 - Math.min(floor, window.innerHeight)
      if (over > 0 && top - over > 64) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollBy({ top: over, behavior: reduce ? 'auto' : 'smooth' })
      }
    }, 120)
    return () => {
      cancelAnimationFrame(t)
      clearTimeout(s)
    }
  }, [])
  const span = Math.max(dist, radius) * 1.12
  // 반경 칸은 너무 작거나(먼 곳) 너무 크지(바로 앞) 않게 · 내 점은 늘 반경 칸 밖 오른쪽
  const zone = Math.min(80, Math.max(6, (radius / span) * 100))
  const me = Math.min(94, Math.max(zone + 5, (dist / span) * 100))
  const left = Math.max(0, dist - radius)
  const fuzzy = acc != null && acc > 100 && left <= acc
  // 360px에서 '길찾기 ›' 옆 한 줄에 들어가게 짧게 · 오차 안내만 두 줄 (굵은 줄 + 할 일)
  const hint: { kind: string; icon: string; text: string; sub?: string } = fuzzy
    ? { kind: 'acc', icon: '📶', text: `위치 오차가 ±${meters(acc!)}로 커요`, sub: '창가나 건물 밖에서 다시 눌러 보세요' }
    : left <= 300
      ? { kind: 'near', icon: '🚶', text: `약 ${meters(left)}만 더 가면 돼요` }
      : left <= 3000
        ? { kind: 'walk', icon: '🚶', text: `걸어서 약 ${walkMin(left)}분 거리예요` }
        : { kind: 'far', icon: '🧭', text: `약 ${meters(left)} 더 가야 해요` }
  return (
    <div
      ref={box}
      data-gps-gauge
      data-gps-hint={hint.kind}
      className="animate-pop space-y-2 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-line [animation-duration:250ms] motion-reduce:animate-none"
    >
      <p className="flex items-baseline justify-between gap-2 text-xs font-semibold">
        <span className="min-w-0 truncate text-emerald-700">📍 행사장 · 반경 {meters(radius)}</span>
        <span className="shrink-0 tabular-nums text-rose-700" data-gps-dist>
          나 · 약 {meters(dist)}
        </span>
      </p>
      <div className="relative h-2.5 rounded-full bg-bg" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-emerald-400" style={{ width: `${zone}%` }} />
        {/* 반경 끝 → 내 위치: 아직 가야 하는 길 */}
        <span
          className="absolute inset-y-0 rounded-r-full bg-rose-200 transition-[width] duration-[250ms] ease-out motion-reduce:transition-none"
          style={{ left: `${zone}%`, width: `${on ? me - zone : 0}%` }}
        />
        <span
          data-gps-me
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 ring-2 ring-white transition-[left] duration-[250ms] ease-out motion-reduce:transition-none"
          style={{ left: `${on ? me : zone}%` }}
        />
      </div>
      <p className="flex items-start gap-2">
        <span aria-hidden>{hint.icon}</span>
        <span className="min-w-0 flex-1 break-keep text-sub">
          <span className={`block ${hint.sub ? 'font-semibold text-ink' : ''}`} data-gps-hint-text>
            {hint.text}
          </span>
          {hint.sub && (
            <span className="block text-xs" data-gps-hint-sub>
              {hint.sub}
            </span>
          )}
        </span>
        {routeHref && hint.kind !== 'acc' && (
          <a href={routeHref} target="_blank" rel="noreferrer" className="shrink-0 font-bold text-brand-600" data-gps-route>
            길찾기 ›
          </a>
        )}
      </p>
    </div>
  )
}

// 출퇴근 성공 때 사방으로 튀는 점 (거리 px, 색)
const BURST = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  const r = 64 + (i % 3) * 14
  return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r), c: ['#10b981', '#2557e8', '#f59e0b', '#f43f5e'][i % 4] }
})

// ✏️ 정기 개선 2026-11-30 14:36: 두 번 누르기를 기다리는 시간 (줄어드는 막대와 같은 값) — 종료는 4초 · 일찍 누른 종료는 6초 · 일찍 누른 시작은 5초(예전 그대로)
const OUT_WAIT = (early: boolean) => (early ? 6000 : 4000)
const EARLY_WAIT = 5000

function elapsedText(fromIso: string, now: number): string {
  const min = Math.max(0, Math.floor((now - new Date(fromIso).getTime()) / 60_000))
  const h = Math.floor(min / 60)
  return h ? `${h}시간 ${min % 60}분` : `${min}분`
}

/**
 * 출근 전 오늘 근무 카드: 시작까지 남은 시간, 시작 시각이 지났으면 근무 시작을 누르라고 (30초마다 갱신)
 * serverNow로 처음 그려서 서버·브라우저 화면이 같게
 */
export function StartCountdown({
  startAt,
  endAt,
  startText,
  serverNow,
  confirmedAt = null,
}: {
  startAt: string
  endAt: string
  startText: string
  serverNow: number
  /** 확정된 때: 시작 시각 뒤에 확정됐으면 '지났어요'(빨강) 대신 차분하게 (늦은 게 아니라 늦게 뽑힌 것) */
  confirmedAt?: string | null
}) {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const diff = Math.round((Date.parse(startAt) - now) / 60_000)
  const span = (m: number) => {
    const h = Math.floor(m / 60)
    return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`
  }
  // 근무 시간이 다 지났으면 표시 안 함
  if (now >= Date.parse(endAt)) return null
  // 3시간보다 많이 남았으면 회색 한 줄로 조용히 (새벽에 열어도 '근무 시작' 버튼만 덩그러니 있지 않게 · 아직 멀었다는 걸 바로 알게) — 정기 개선 2026-11-24 01:35
  if (diff > 180)
    return (
      <p className="flex items-center gap-1.5 px-1 text-sm text-sub" data-start-far>
        <Icon name="clock" className="shrink-0 text-mute" />
        <span>
          {startText} 시작까지 <b className="font-semibold text-ink tabular-nums">{span(diff)}</b>
        </span>
      </p>
    )
  if (diff <= 0 && confirmedAt && Date.parse(confirmedAt) > Date.parse(startAt))
    return (
      <p className="flex items-center gap-2.5 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900" data-start-late="after-confirm">
        <span aria-hidden>⏰</span>
        <span className="min-w-0">
          <b className="block font-semibold">{startText} 시작 뒤에 확정됐어요</b>
          <span className="block text-xs">오는 중이면 도착 시간을 알려 주세요</span>
        </span>
      </p>
    )
  // ✏️ 정기 개선 2026-12-29 14:35 (새로 추가): 15분 안이면 같은 줄을 주황 칸으로 + 끝에 작은 점(퍼지는 고리) — 곧 시작이라는 걸 한눈에
  //   파란 칸 → 주황 칸으로 바뀔 때 0.25초 톡 · 움직임 줄이기면 톡·고리 없음 · 글자는 그대로 · 예전: 시작 직전까지 같은 파란 칸
  if (diff > 0 && diff <= 15)
    return (
      <p className="flex animate-pop items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 [animation-duration:250ms] motion-reduce:animate-none" data-start-soon>
        <span aria-hidden>⏱</span> {startText} 시작까지 {span(diff)}
        <span className="relative ml-auto flex size-2 shrink-0" aria-hidden data-start-soon-dot>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
        </span>
      </p>
    )
  return diff > 0 ? (
    <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700">
      <span aria-hidden>⏱</span> {startText} 시작까지 {span(diff)}
    </p>
  ) : (
    // 두 줄로 나눠 짧게: 굵게 '얼마나 지났는지' · 아래 작게 '할 일' (360px에서 세 줄로 들쭉날쭉 꺾이던 것)
    <p className="flex items-center gap-2.5 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700" data-start-late>
      <span aria-hidden>⚠️</span>
      <span className="min-w-0">
        <b className="block font-semibold">
          {diff === 0 ? `${startText} 시작 시각이에요` : `${startText} 시작 · ${span(-diff)} 지났어요`}
        </b>
        <span className="block text-xs">도착했다면 근무 시작을 눌러 주세요</span>
      </span>
    </p>
  )
}

export function ClockPanel({
  jobId,
  open,
  useLocation,
  gpsRequired = false,
  endAt,
  endText,
  serverNow,
  askedAt = null,
  askSeen = null,
  startAt,
  paidFrom,
  outAskedAt = null,
  changeAskTo = null,
  askedIso = null,
  waitHelp = null,
  arriveOk = false,
  routeHref = null,
  brk = null,
  endOpen = false,
}: {
  /**
   * ✏️ 정기 개선 2026-12-29 17:35 (새로 추가): '행사 끝날 때까지' 공고 (끝나는 시간을 몰라 출퇴근 기록대로 계산)
   * 막대 아래 '종료(18:00)까지' → '예정 종료(18:00)까지' · 예정 종료가 지나도 주황 '종료 · 지났어요' 대신 차분한 파란 상자
   * '⏳ 예정 18:00 지남 · n 더 일하는 중' (분이 바뀌면 숫자 0.25초 톡 · 움직임 줄이기면 없음) + '행사가 끝나면 근무 종료를 눌러 주세요' + '일한 시간은 기록대로 급여에 들어가요'
   * 담당자가 근무 종료 버튼을 보냈으면 그 줄(빨강)은 예전 그대로 · 변경 동의 기다림이면 예전 주황 상자 그대로 · 없으면(false) 예전과 똑같음
   */
  endOpen?: boolean
  /**
   * ✏️ 정기 개선 2026-12-24 00:35 (새로 추가): 공고에 적힌 휴게 시간 (서버가 그날 시각으로 바꿔 줌 · 근무 시간 안일 때만)
   * '종료까지' 초록 막대 위에 주황 칸 (0.25초 차오름) + 막대 아래 왼쪽 '☕ 휴게 12:00~13:00' / 쉬는 중이면 '☕ 쉬는 시간 · 13:00까지' (주황 굵게)
   * 예전: 휴게 표시 없이 초록 막대와 '종료(18:00)까지 …'만 · 없으면(null) 예전과 똑같음
   */
  brk?: BreakAt | null
  /**
   * ✏️ 정기 개선 2026-12-16 02:35 (새로 추가): 행사장 길찾기 링크 (카카오맵) — 현장 위치 확인에 '멀어서' 막혔을 때 거리 막대 옆 '길찾기 ›'
   * 예전: 막혔을 때 길찾기는 위 연락처 줄에만
   */
  routeHref?: string | null
  /**
   * ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 오늘 보낸 출근 확인 요청의 정확한 시각(ISO) — 기다리는 상자에 '방금'/'n분째' (30초마다 갱신)
   * 예전: '11:42 출근 확인 요청함'만 (얼마나 기다렸는지는 직접 셈)
   */
  askedIso?: string | null
  /**
   * ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 10분 넘게 기다리면 같은 카드의 연락처 줄로 가는 안내 ('오래 걸리면 현장 담당에게 전화해 주세요 ↑')
   * href: 그 줄의 #주소 · who: '현장 담당' / '회사 담당' (연락처가 없으면 null → 안내 없음)
   */
  waitHelp?: { href: string; who: string } | null
  /**
   * ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 지금 근무가 담당자가 출근 확인 요청을 승인해 시작된 것 (내 출근 기록의 source·note로 판단)
   * 근무 중 줄 아래 '✓ 담당자 확인 · 출근 확인 요청한 시각으로 시작했어요' + 이 휴대폰에서 기다리던 화면이었으면 출근 성공 효과 한 번
   */
  arriveOk?: boolean
  /**
   * ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 담당자가 오늘 근무시간을 바꿔 답을 기다리는 중이면 바뀌는 시간 ('18:30까지로')
   * 종료 시각이 지난 상자에 '근무 종료를 눌러 주세요' 대신 '변경 동의를 기다려요 · … 위에서 답해 주세요' (누르면 위 변경 카드로)
   */
  changeAskTo?: string | null
  /**
   * ✏️ 정기 개선 2026-11-29 02:36: 종료 시각이 지난 뒤 담당자가 이 공고로 '🏁 근무 종료 확인'을 보냈으면 그 시각 (HH:MM · 오늘 출근한 뒤에 온 것만)
   * 근무 종료 안내 상자에 '담당자가 근무 종료를 기다려요 · HH:MM' — 알림을 놓쳐도 화면에서 바로 보이게
   */
  outAskedAt?: string | null
  /**
   * '일찍 누른 출근은 시작 시각부터 인정' 공고: 급여를 세기 시작하는 시각(HH:MM).
   * 근무 중이면 '급여는 HH:MM부터 계산돼요' · 일찍 누를 때 묻는 안내에도 한 줄 (일찍 와서 누른 시간까지 받는 줄 알지 않게)
   */
  paidFrom?: string
  /** 오늘 근무 시작 시각(ISO): 한 시간도 더 전에 '근무 시작'을 누르면 한 번 더 묻기 (집에서 실수로 누르지 않게) */
  startAt?: string
  jobId: string
  /**
   * clock_in·startText는 급여에 쓰는 출근 시각 (담당자가 고쳤으면 고친 시각) · fixedFrom: 고쳤을 때 원래 찍힌 시각 'HH:MM'
   * ✏️ 정기 개선 2026-11-27 09:36: 담당자가 출근을 고쳐도 카드가 원래 시각을 보여 주던 것 (알림·지난 근무와 말이 달랐음)
   */
  open: { id: string; clock_in: string; startText: string; fixedFrom?: string | null } | null
  useLocation: boolean
  /** 현장 반경 안에서만 근무 시작 가능 */
  gpsRequired?: boolean
  /** 계약 종료 시각 (지나면 근무 종료를 누르라고 안내) */
  endAt?: string
  endText?: string
  /** 서버가 그린 시각: 처음 화면을 서버와 같게 그려서 (분이 바뀌는 순간에도) 경과 시간 글자가 어긋나지 않게 */
  serverNow?: number
  /** 오늘 담당자에게 보낸 출근 확인 요청 시각 (HH:MM, 아직 처리 전) */
  askedAt?: string | null
  /** ✏️ 그 요청을 담당자가 읽었는지·답장 (정기 개선 2026-11-26 19:35) */
  askSeen?: Seen | null
}) {
  const [pending, start] = useTransition()
  const [result, setResult] = useState<ClockResult | null>(null)
  const [now, setNow] = useState(() => serverNow ?? Date.now())
  const [step, setStep] = useState('')
  // 시작 직후 같은 자리의 버튼이 '근무 종료'로 바뀌므로, 두 번 눌러야 종료되게 해서 실수를 막음
  const [confirmOut, setConfirmOut] = useState(false)
  // 시작 한 시간도 더 전에 '근무 시작'을 누르면: 남은 시간 문구 (한 번 더 눌러야 시작)
  const [early, setEarly] = useState<string | null>(null)
  // ✏️ 정기 개선 2026-11-30 14:36: 종료 시각보다 30분 넘게 일찍 '근무 종료'를 누름 → '아직 종료 시각 전이에요' (예전: 늘 '실수로 끝나지 않도록…' 한 줄)
  const [outEarly, setOutEarly] = useState(false)
  // ✏️ 정기 개선 2027-01-02 18:35 (새로 추가): 담당자가 근무시간 변경(예: '18:30까지로')을 물어 답을 기다리는 중 (종료 버튼 안내를 따로 받았으면 예전 그대로)
  //   → '근무 종료' 첫 누름에 '근무 시간 변경에 먼저 답해 주세요 ↑' (아래 안내 · 6초) — 변경에 답하지 않고 예전 시각에 끝내는 실수를 막음 (두 번 누르면 예전처럼 종료)
  const askFirst = !!changeAskTo && !outAskedAt
  // ✏️ 정기 개선 2026-11-30 14:36: 두 번 누르기를 기다리는 회차 (버튼 아래 줄어드는 막대를 처음부터 다시)
  const [armed, setArmed] = useState(0)
  const [celebrate, setCelebrate] = useState(0)
  const [geo, setGeo] = useState<GeoProblem | null>(null)
  // 인터넷이 끊겨 기록하지 못했으면 연결되는 대로 다시 시도 (지하 행사장 등)
  const [offline, setOffline] = useState(false)
  const lastPos = useRef<{ lat: number; lng: number } | null>(null)
  // ✏️ 정기 개선 2026-12-16 02:35 (새로 추가): 마지막으로 잡은 위치의 오차(m) — 거리 막대 아래 '위치 오차가 커요' 안내에만 씀
  const [acc, setAcc] = useState<number | null>(null)
  const [asked, setAsked] = useState<ClockResult | null>(null)
  const [asking, startAsk] = useTransition()
  // 현장 위치 확인에 연달아 막힌 횟수: 두 번째부터는 같은 버튼을 또 누르지 않게 출근 확인 요청 칸으로 데려감
  const [gpsFails, setGpsFails] = useState(0)
  // 막힌 횟수는 오늘 이 공고 기준으로 잠깐 기억 (인사이트: 위치에 막힌 근무자가 홈·문의를 오가며 화면을 다시 열 때마다
  // 횟수가 0으로 돌아가 '담당자에게 출근 확인 요청'으로 바뀌지 않고 근무 시작만 계속 누름)
  const failKey = `gps-fails:${jobId}:${kstDate()}`
  useEffect(() => {
    try {
      const n = Number(sessionStorage.getItem(failKey))
      if (n > 0) setGpsFails(n)
    } catch {}
  }, [failKey])
  const countGps = (failed: boolean) =>
    setGpsFails((n) => {
      const v = failed ? n + 1 : 0
      try {
        if (v) sessionStorage.setItem(failKey, String(v))
        else sessionStorage.removeItem(failKey)
      } catch {}
      return v
    })
  const askBox = useRef<HTMLDivElement>(null)
  // '근무 종료하러 가기'(/me#clock)로 왔으면 버튼을 화면 가운데로 (위에 카드가 많으면 영역 머리만 보이고 버튼은 화면 밖이던 것)
  // 문의 채팅의 '근무 시작하러 가기' 버튼으로 와도 같음 · 버튼 둘레가 몇 번 번쩍여서 어디를 누를지 바로 보이게
  const mainBtn = useRef<HTMLButtonElement>(null)
  // 근무 시작 전에도 (문의 채팅 '근무 시작하러 가기' · 마지막 서류 서명 뒤) — 화면에 보이는 첫 근무 버튼 하나만
  useEffect(() => {
    if (location.hash !== '#clock') return
    let off = 0
    const t = setTimeout(() => {
      const el = mainBtn.current
      // 접힌 칸 안(오늘 근무일이 아닌 사람의 '담당자가 오늘 나와 달라고 했나요?') 버튼은 건너뜀
      const first = [...document.querySelectorAll<HTMLElement>('[data-clock-main]')].find((b) => b.checkVisibility?.() ?? true)
      if (!el || first !== el) return
      el.scrollIntoView({ block: 'center' })
      el.setAttribute('data-flash', '')
      off = window.setTimeout(() => el.removeAttribute('data-flash'), 3200)
    }, 60)
    return () => {
      clearTimeout(t)
      clearTimeout(off)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 위치 권한이 이미 꺼져 있으면 누르기 전에 미리 알려 줌 (지원하는 브라우저만)
  useEffect(() => {
    if (!useLocation || !navigator.permissions?.query) return
    let status: PermissionStatus | null = null
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((s) => {
        status = s
        const sync = () => setGeo((g) => (s.state === 'denied' ? 'denied' : g === 'denied' ? null : g))
        sync()
        s.onchange = sync
      })
      .catch(() => {})
    return () => {
      if (status) status.onchange = null
    }
  }, [useLocation])

  useEffect(() => {
    if (!confirmOut) return
    // ✏️ 정기 개선 2026-11-30 14:36: 일찍 누른 경우엔 남은 시간을 읽을 수 있게 6초 (예전: 늘 4초) · 버튼이 탭 줄 근처여도 안내가 가려지지 않게 가운데로
    // ✏️ 정기 개선 2027-01-02 18:35: 변경 답 기다림(askFirst)도 일찍 누른 것처럼 6초 · 가운데로 (예전: outEarly만)
    if (outEarly || askFirst) mainBtn.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const t = setTimeout(() => {
      setConfirmOut(false)
      setOutEarly(false)
    }, OUT_WAIT(outEarly || askFirst))
    return () => clearTimeout(t)
  }, [confirmOut, outEarly, askFirst])
  useEffect(() => {
    if (!early) return
    // 버튼이 화면 아래(탭 줄 근처)에 있어도 아래 안내가 가려지지 않게
    mainBtn.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const t = setTimeout(() => setEarly(null), EARLY_WAIT)
    return () => clearTimeout(t)
  }, [early])

  useEffect(() => {
    if (!open) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [open])

  const press = () => {
    if (open && !confirmOut) {
      haptic(10)
      // ✏️ 정기 개선 2026-11-30 14:36: 종료 시각까지 30분보다 많이 남았으면 아직 종료 전이라고 (남은 시간은 바로 위 줄에 · 모르고 일찍 끝내지 않게)
      setOutEarly(!!endAt && Date.parse(endAt) - Date.now() > 30 * 60_000)
      setArmed((n) => n + 1)
      setConfirmOut(true)
      return
    }
    // 시작 한 시간도 더 전: 한 번 더 눌러야 시작 (현장에 일찍 온 거면 그대로 한 번 더)
    if (!open && startAt && !early) {
      const left = Math.round((Date.parse(startAt) - Date.now()) / 60_000)
      if (left > 60) {
        haptic(10)
        setArmed((n) => n + 1) // ✏️ 정기 개선 2026-11-30 14:36: 줄어드는 막대
        setEarly(`${Math.floor(left / 60)}시간${left % 60 ? ` ${left % 60}분` : ''}`)
        return
      }
    }
    setConfirmOut(false)
    setOutEarly(false)
    setEarly(null)
    run()
  }

  // ✏️ 정기 개선 2027-01-01 17:35: '위치 확인 중…'을 누르자마자 보이게 전환(start) 밖에서 먼저 바꿈
  //   (전환 안에서 바꾼 값은 전환이 끝날 때까지 화면에 안 나와, 위치 찾는 동안 버튼이 '처리 중…'으로만 보였음)
  //   예전: const run = () =>\n    start(async () => { … })  — 안쪽 내용은 그대로
  const run = () => {
    if (useLocation) setStep(LOCATING)
    start(async () => {
      setResult(null)
      setAsked(null)
      let pos: { lat: number; lng: number } | null = null
      if (useLocation) {
        setStep(LOCATING) // ✏️ 정기 개선 2027-01-01 17:35: 같은 글을 상수로 (예전: setStep('위치 확인 중…'))
        const r = await getPosition()
        pos = r.pos
        setGeo(r.problem)
        setAcc(r.acc) // ✏️ 정기 개선 2026-12-16 02:35
      }
      lastPos.current = pos
      setStep(RECORDING) // ✏️ 정기 개선 2027-01-01 17:35: 같은 글을 상수로 (예전: setStep('기록 중…'))
      let res: ClockResult
      try {
        if (!navigator.onLine) throw new Error('offline')
        res = open ? await clockOut(open.id, pos?.lat ?? null, pos?.lng ?? null) : await clockIn(jobId, pos?.lat ?? null, pos?.lng ?? null)
      } catch {
        // 서버에 닿지 못함: 화면이 오류로 바뀌지 않게 하고, 연결되면 자동으로 다시 누름
        setStep('')
        setOffline(true)
        setResult({ error: `인터넷 연결이 약해 기록하지 못했어요. 연결되면 자동으로 다시 ${open ? '종료를' : '시작을'} 눌러 드릴게요.` })
        return
      }
      setOffline(false)
      setResult(res)
      countGps(!!res.gps)
      setStep('')
      setNow(Date.now())
      if (res.ok) {
        const id = Date.now()
        setCelebrate(id)
        setTimeout(() => setCelebrate((c) => (c === id ? 0 : c)), 1500)
      }
    })
  } // ✏️ 정기 개선 2027-01-01 17:35: 위 run 블록 닫음

  // 연결이 돌아오면 한 번 다시 시도 (계속 안 되면 다음 연결 때 또)
  const retry = useRef(run)
  retry.current = run
  const busy = useRef(false)
  busy.current = pending
  useEffect(() => {
    if (!offline) return
    const again = () => !busy.current && retry.current()
    window.addEventListener('online', again)
    const t = setInterval(() => navigator.onLine && again(), 20_000)
    return () => {
      window.removeEventListener('online', again)
      clearInterval(t)
    }
  }, [offline])

  // 현장 위치 확인에 막혔을 때: 담당자에게 출근 확인 요청 (요청한 시각으로 출근 처리)
  const ask = () =>
    startAsk(async () => {
      try {
        setAsked(await requestClockIn(jobId, lastPos.current?.lat ?? null, lastPos.current?.lng ?? null))
      } catch {
        setAsked({ error: '인터넷 연결이 약해요. 신호가 잡히는 곳에서 다시 눌러 주세요.' })
      }
    })

  // 요청해 둔 것 (서버 기록 또는 방금 보낸 것)
  const waiting = !open && (!!askedAt || !!asked?.ok)
  // ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 기다리는 동안 'n분째'가 바뀌게 30초마다 · 기다리던 화면이었다는 표시를 이 휴대폰에 잠깐 남김 (승인돼 근무 중으로 바뀌면 효과 한 번)
  const waitKey = `arrive-wait:${jobId}:${kstDate()}`
  useEffect(() => {
    if (!waiting) return
    try {
      sessionStorage.setItem(waitKey, '1')
    } catch {}
    if (!askedIso) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [waiting, askedIso, waitKey])
  useEffect(() => {
    if (!open || !arriveOk) return
    let seen = false
    try {
      seen = sessionStorage.getItem(waitKey) === '1'
      sessionStorage.removeItem(waitKey)
    } catch {}
    if (!seen) return
    haptic(10)
    const id = Date.now()
    setCelebrate(id)
    const t = setTimeout(() => setCelebrate((c) => (c === id ? 0 : c)), 1500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id, arriveOk])
  const waitMin = waiting && askedIso ? Math.max(0, Math.floor((now - Date.parse(askedIso)) / 60_000)) : null
  // 출근 확인 요청 칸: 위치에 막혔을 때, 또는 현장 확인이 필요한 공고인데 위치 권한이 꺼진 걸 미리 알 때 (누르기 전부터)
  const showAsk = !open && !pending && !waiting && (!!result?.gps || (gpsRequired && geo === 'denied'))
  // 위치 확인에 두 번 연달아 막히면: 큰 버튼을 '담당자에게 출근 확인 요청'으로 바꿈
  // (이용 기록: 위치에 막힌 근무자가 근무 시작만 예닐곱 번씩 다시 누르고, 아래의 출근 확인 요청은 거의 누르지 않았음)
  // '위치 다시 확인'은 큰 버튼 아래 작은 버튼으로 남김
  const stuck = showAsk && gpsFails >= 2
  // (요청 칸은 처리 중엔 숨었다가 끝나면 다시 그려지므로, 다시 보일 때 옮김)
  useEffect(() => {
    if (stuck) mainBtn.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [stuck])

  return (
    // 근무 중이면 '근무 종료하러 가기'(/me#clock)가 여기로 데려옴
    <div id={open ? 'clock' : undefined} className="relative scroll-mt-24 space-y-3">
      {celebrate > 0 && (
        <div key={celebrate} aria-hidden className="burst">
          {BURST.map((d, i) => (
            <i key={i} style={{ '--x': `${d.x}px`, '--y': `${d.y}px`, background: d.c } as React.CSSProperties} />
          ))}
          <span className="grid size-16 animate-pop place-items-center rounded-full bg-white shadow-xl ring-4 ring-emerald-100">
            <svg viewBox="0 0 24 24" className="size-9 text-emerald-500" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
            </svg>
          </span>
        </div>
      )}
      {open && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800">
          <span className="flex items-center gap-2 font-semibold">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            근무 중 · {open.startText} 시작
          </span>
          {/* 분이 바뀔 때마다 숫자가 살짝 톡 (지금도 세고 있다는 느낌) */}
          {/* ✏️ 정기 개선 2027-01-02 06:35: 막 시작해 '0분'이면 흐리게 (1분부터 또렷 · 글자는 그대로) — 예전 className="shrink-0 animate-pop text-sm font-bold tabular-nums" */}
          <span key={elapsedText(open.clock_in, now)} className={`shrink-0 animate-pop text-sm font-bold tabular-nums transition-opacity duration-200 motion-reduce:transition-none ${now - new Date(open.clock_in).getTime() < 60_000 ? 'opacity-45' : ''}`} data-elapsed>
            {elapsedText(open.clock_in, now)}
          </span>
        </div>
      )}
      {/* ✏️ 정기 개선 2026-11-27 09:36: 담당자가 출근 시각을 고쳤으면 그 말 그대로 한 줄 (문의함 알림·지난 근무와 같은 모양 · 0.25초 톡) */}
      {open?.fixedFrom && (
        <p className="-mt-1 animate-pop px-1 text-xs text-sub [animation-duration:250ms]" data-start-fixed>
          <span className="rounded-full bg-amber-50 px-1.5 py-px text-[11px] font-semibold text-amber-700">담당자가 고침</span> 출근 {open.fixedFrom} → {open.startText}
        </p>
      )}
      {/* ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 출근 확인 요청을 담당자가 승인해 시작된 근무 — 왜 그 시각으로 시작됐는지 한 줄 (위 '담당자가 고침'과 같은 모양 · 고친 시각이 있으면 그 줄만) */}
      {open && arriveOk && !open.fixedFrom && (
        <p className="-mt-1 animate-pop px-1 text-xs text-sub [animation-duration:250ms] motion-reduce:animate-none" data-arrive-ok>
          <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[11px] font-semibold text-emerald-700">✓ 담당자 확인</span> 출근 확인 요청한 시각으로 시작했어요
        </p>
      )}
      {open && paidFrom && (
        <p className="-mt-1 px-1 text-xs font-semibold text-emerald-700" data-paid-from>
          일찍 시작했어요 · 급여는 {paidFrom}부터 계산돼요
        </p>
      )}
      {/* 계약 종료까지 얼마나 남았는지 */}
      {open && endAt && now < Date.parse(endAt) && (
        <div className="space-y-1">
          {/* ✏️ 정기 개선 2026-12-24 00:35: 막대 상자에 relative (안에 쉬는 시간 칸을 겹쳐 그리려고) — 예전: 'h-2 overflow-hidden rounded-full bg-bg' */}
          <div className="relative h-2 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-700"
              style={{
                width: `${Math.min(100, Math.max(2, ((now - Date.parse(open.clock_in)) / Math.max(1, Date.parse(endAt) - Date.parse(open.clock_in))) * 100))}%`,
              }}
            />
            {/* ✏️ 정기 개선 2026-12-24 00:35 (새로 추가): 쉬는 시간 칸 — 주황 반투명 (쉬는 중이면 진하게) · 0.25초 왼쪽부터 차오름 · 움직임 줄이기면 없음
                막대는 출근 시각 ~ 종료 시각 기준 (출근 전에 끝난 휴게는 안 그림) */}
            {brk && (() => {
              const s0 = Date.parse(open.clock_in)
              const span = Math.max(1, Date.parse(endAt) - s0)
              const bs = Date.parse(brk.startAt)
              const be = Date.parse(brk.endAt)
              if (be <= s0) return null
              const left = Math.min(100, Math.max(0, ((bs - s0) / span) * 100))
              const width = Math.max(0, Math.min(100, ((be - s0) / span) * 100) - left)
              if (width <= 0) return null
              const breakNow = now >= bs && now < be
              return (
                <span
                  aria-hidden
                  className={`absolute inset-y-0 origin-left animate-[grow_0.25s_ease-out_0.1s_both] rounded-full motion-reduce:animate-none ${breakNow ? 'bg-amber-500' : 'bg-amber-400/70'}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                  data-clock-break={breakNow ? 'now' : now < bs ? 'soon' : 'done'}
                />
              )
            })()}
          </div>
          {/* ✏️ 정기 개선 2026-12-24 04:35: 00:35에 넣은 왼쪽 '☕ 휴게 …/쉬는 시간 · …까지' 글을 뺌 — 바로 위 '출근 전에 챙길 것' 상자가 이미 '휴게 …'·'지금 휴게 시간 · …까지'를 보여 줘서 같은 말이 두 번 나왔어요
              막대 안 주황 칸은 그대로 · 아래 줄은 맨 처음 모양 그대로 되돌림 (00:35 예전 = 지금: 오른쪽 '종료(…)까지' 한 줄만) */}
          <p className="text-right text-xs font-semibold text-sub">
            {/* ✏️ 정기 개선 2026-12-29 17:35: '행사 끝날 때까지' 공고면 앞에 '예정 ' (예전: 늘 '종료(18:00)까지 …') */}
            {endOpen && <span data-end-open-left>예정 </span>}종료({endText})까지 {elapsedText(new Date(now).toISOString(), Date.parse(endAt))}
          </p>
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-29 17:35 (새로 추가): '행사 끝날 때까지' 공고 — 예정 종료가 지나도 늦은 게 아니라서 차분한 파란 상자
          '⏳ 예정 18:00 지남 · 1시간 5분 더 일하는 중' (분이 바뀌면 숫자 톡 0.25초) · 할 일 · 급여는 기록대로 (확인 뒤 들어간다는 말은 이 공고엔 맞지 않음)
          담당자가 근무 종료 버튼을 보냈으면 그 줄은 예전과 같은 빨간 글 · 변경 동의를 기다리면 아래 예전 주황 상자 그대로 */}
      {endOpen && open && endAt && now >= Date.parse(endAt) && !(changeAskTo && !outAskedAt) && (
        <p className="flex items-center gap-2.5 rounded-xl bg-brand-50 px-4 py-2.5 text-sm text-brand-900" data-end-open-over>
          <span aria-hidden>⏳</span>
          <span className="min-w-0">
            <b className="block font-semibold">
              예정 {endText} 지남 ·{' '}
              <span key={Math.floor((now - Date.parse(endAt)) / 60_000)} className="inline-block animate-pop tabular-nums [animation-duration:250ms] motion-reduce:animate-none" data-end-open-more>
                {elapsedText(endAt, now)}
              </span>{' '}
              더 일하는 중
            </b>
            <span className="block text-xs">행사가 끝나면 근무 종료를 눌러 주세요</span>
            <span className="block text-xs text-brand-800/80">일한 시간은 기록대로 급여에 들어가요</span>
            {outAskedAt && (
              <span className="mt-1 block animate-pop text-xs font-bold text-rose-700 [animation-duration:250ms] motion-reduce:animate-none" data-out-asked>
                담당자가 근무 종료를 기다려요 · {outAskedAt}
              </span>
            )}
          </span>
        </p>
      )}
      {/* 종료 시각이 지남: 굵게 '얼마나 지났는지'(30초마다 갱신) · 아래 작게 할 일 · 급여 규칙 (한 덩어리 세 줄 문장이던 것) */}
      {/* ✏️ 정기 개선 2026-12-29 17:35: 위 '행사 끝날 때까지' 상자를 보일 때는 이 상자를 안 보임 (조건 앞에 더함 · 상자 안은 예전 그대로) */}
      {!(endOpen && !(changeAskTo && !outAskedAt)) && open && endAt && now >= Date.parse(endAt) && (
        <p className="flex items-center gap-2.5 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900" data-end-over>
          <span aria-hidden>⏰</span>
          <span className="min-w-0">
            <b className="block font-semibold">
              {endText} 종료 · {elapsedText(endAt, now)} 지났어요
            </b>
            {/* ✏️ 정기 개선 2026-12-12 21:35: 담당자가 근무시간을 바꿔 답을 기다리면 → 근무 종료 대신 변경에 답하라고 (위 카드로 · 0.25초 톡 · 움직임 줄이기면 없음)
                예전: 늘 '끝났으면 근무 종료를 눌러 주세요' + '넘은 시간은 확인 뒤 급여에 들어가요' */}
            {/* 담당자가 근무 종료 버튼을 따로 보냈으면 그 말이 먼저 (예전 안내 그대로) */}
            {changeAskTo && !outAskedAt ? (
              <>
                <a href="#shift-ask" className="mt-0.5 block animate-pop text-xs font-bold text-amber-900 underline decoration-amber-300 underline-offset-2 [animation-duration:250ms] motion-reduce:animate-none" data-end-over-ask>
                  변경 동의를 기다려요 · {changeAskTo} 바꿀지 위에서 답해 주세요 <span aria-hidden>↑</span>
                </a>
                <span className="block text-xs text-amber-800/80">동의하면 바뀐 시간까지 급여에 들어가요</span>
              </>
            ) : (
              <>
                <span className="block text-xs">끝났으면 근무 종료를 눌러 주세요</span>
                <span className="block text-xs text-amber-800/80">넘은 시간은 확인 뒤 급여에 들어가요</span>
              </>
            )}
            {/* ✏️ 정기 개선 2026-11-29 02:36: 담당자가 근무 종료 버튼을 보냈으면 그 시각 (0.25초 톡 · 움직임 줄이기면 없음) */}
            {outAskedAt && (
              <span className="mt-1 block animate-pop text-xs font-bold text-rose-700 [animation-duration:250ms] motion-reduce:animate-none" data-out-asked>
                담당자가 근무 종료를 기다려요 · {outAskedAt}
              </span>
            )}
          </span>
        </p>
      )}
      {/* 담당자에게 출근 확인을 요청해 둔 상태: 다시 같은 버튼을 누르며 헤매지 않게 기다리는 중임을 알려 줌 (확인되면 화면이 저절로 바뀜) */}
      {waiting && (
        <div role="status" data-arrive-wait className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700 ring-1 ring-brand-100">
          <p className="flex items-center gap-2 font-bold">
            <span className="relative flex size-2.5 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-brand-500" />
            </span>
            {askedAt ? `${askedAt} 출근 확인 요청함` : '출근 확인 요청함'}
            {/* ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 얼마나 기다렸는지 — 분이 바뀌면 0.25초 톡 · 10분 넘으면 주황 (담당자 화면의 'n분째 기다려요'와 같은 기준) */}
            {waitMin != null && (
              <span
                key={waitMin}
                className={`ml-auto shrink-0 animate-pop whitespace-nowrap rounded-full px-2 py-px text-xs font-bold tabular-nums [animation-duration:250ms] motion-reduce:animate-none ${waitMin >= 10 ? 'bg-amber-100 text-amber-800' : 'bg-white text-brand-700'}`}
                data-arrive-wait-min={waitMin}
              >
                {waitMin < 1 ? '방금' : `${waitMin}분째`}
              </span>
            )}
          </p>
          <p className="mt-0.5">담당자가 확인하면 요청한 시각으로 출근 처리되고, 이 화면도 저절로 바뀌어요.</p>
          {/* ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 10분 넘게 확인이 없으면 같은 카드의 연락처 줄로 (전화 버튼은 거기 그대로 · 한 번만 보이게) */}
          {waitMin != null && waitMin >= 10 && waitHelp && (
            <a href={waitHelp.href} className="mt-1.5 block animate-pop text-xs font-bold text-amber-800 underline decoration-amber-300 underline-offset-2 [animation-duration:250ms] motion-reduce:animate-none" data-arrive-wait-help>
              오래 걸리면 {waitHelp.who}에게 전화해 주세요 <span aria-hidden>↑</span>
            </a>
          )}
          {/* ✏️ 담당자가 요청을 봤는지·답장 (화면을 다시 그릴 때 · 정기 개선 2026-11-26 19:35) */}
          {askedAt && askSeen && <SeenLine seen={askSeen} className="mt-1.5 text-xs" />}
        </div>
      )}
      {stuck ? (
        <div className="space-y-2" data-clock-stuck>
          <button
            ref={mainBtn}
            data-clock-main
            type="button"
            onClick={ask}
            disabled={asking}
            data-track="출근 확인 요청"
            className="w-full rounded-2xl bg-brand-600 py-5 text-xl font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60"
          >
            {asking ? '요청 중…' : '담당자에게 출근 확인 요청'}
          </button>
          <p className="text-center text-sm text-sub">현장에 도착했다면 눌러 주세요. 확인되면 지금 시각으로 출근 처리돼요.</p>
          <button type="button" onClick={press} disabled={pending} className="mx-auto block py-1 text-sm font-semibold text-sub underline-offset-2 hover:underline" data-retry-gps>
            {pending ? step || '확인 중…' : '위치 다시 확인하고 근무 시작'}
          </button>
          {asked?.error && <p className="text-center text-sm font-semibold text-rose-600">{asked.error}</p>}
        </div>
      ) : (
      <button
        ref={mainBtn}
        data-clock-main
        type="button"
        onClick={press}
        disabled={pending}
        data-track={!open ? '근무 시작' : '근무 종료'}
        data-confirm={open && !confirmOut ? 'idle' : undefined}
        className={`relative w-full overflow-hidden rounded-2xl py-5 text-xl font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60 ${
          !open
            ? 'bg-emerald-500 hover:bg-emerald-600'
            : confirmOut
              ? 'bg-rose-700 shadow-rose-300'
              : 'bg-rose-500 hover:bg-rose-600'
        }`}
      >
        {pending ? step || '처리 중…' : !open ? (early ? '한 번 더 누르면 시작' : '근무 시작') : confirmOut ? '한 번 더 누르면 종료' : '근무 종료'}
        {/* ✏️ 정기 개선 2026-11-30 14:36: 한 번 더 누를 수 있는 시간이 버튼 아래에서 줄어듦 (끝나면 처음 버튼으로 · 움직임 줄이기면 없음) */}
        {!pending && ((open && confirmOut) || (!open && early)) && (
          <span
            key={armed}
            aria-hidden
            data-confirm-drain
            className="absolute inset-x-0 bottom-0 h-1 origin-left animate-grow bg-white/70 [animation-delay:0ms] [animation-direction:reverse] [animation-timing-function:linear] motion-reduce:hidden"
            style={{ animationDuration: `${open ? OUT_WAIT(outEarly || askFirst) : EARLY_WAIT}ms` }} // ✏️ 정기 개선 2027-01-02 18:35: askFirst도 6초 (예전: OUT_WAIT(outEarly))
          />
        )}
        {/* ✏️ 정기 개선 2027-01-01 17:35 (새로 더함): 위치를 찾는 동안 버튼 아래가 왼쪽부터 10초(위치 찾기 최대 시간)에 걸쳐 차오름 — 얼마나 기다리면 되는지 보이게 · 움직임 줄이기면 없음 */}
        {pending && step === LOCATING && (
          <span
            aria-hidden
            data-locate-fill
            className="absolute inset-x-0 bottom-0 h-1 origin-left animate-grow bg-white/70 [animation-delay:0ms] [animation-timing-function:linear] motion-reduce:hidden"
            style={{ animationDuration: `${GEO_TIMEOUT}ms` }}
          />
        )}
      </button>
      )}
      {/* ✏️ 정기 개선 2027-01-01 17:35 (새로 더함): 누른 뒤 기다리는 동안 한 줄 안내 — 위치 찾는 중(3초 지나면 '창가·입구 쪽에서') / 기록 중(화면을 닫지 마세요) */}
      {!stuck && pending && (step === LOCATING || step === RECORDING) && <ClockWait key={step} step={step} />}
      {/* ✏️ 정기 개선 2027-01-02 18:35: 변경 답 기다림이면 아래 새 안내가 대신 (조건에 !askFirst만 더함 · 글은 그대로) */}
      {confirmOut && !pending && !outEarly && !askFirst && <p className="text-center text-sm font-semibold text-rose-600">실수로 끝나지 않도록 한 번 더 눌러야 종료돼요.</p>}
      {/* ✏️ 정기 개선 2026-11-30 14:36: 종료 시각보다 30분 넘게 일찍 누름 → 아직 종료 전 + 언제 눌러야 하는지 (남은 시간은 버튼 바로 위 줄 · 0.25초 톡 · 움직임 줄이기면 없음) */}
      {/* ✏️ 정기 개선 2027-01-02 18:35: 변경 답 기다림이면 아래 새 안내가 대신 (조건에 !askFirst만 더함 · 안은 그대로) */}
      {confirmOut && !pending && outEarly && !askFirst && (
        <p className="animate-pop text-center text-sm text-rose-700 [animation-duration:250ms] motion-reduce:animate-none" data-early-out>
          <b className="block font-semibold">아직 종료 시각 전이에요</b>
          <span className="block text-xs">담당자가 끝내자고 했으면 한 번 더 눌러 주세요</span>
        </p>
      )}
      {/* ✏️ 정기 개선 2027-01-02 18:35 (새로 추가): 담당자가 근무시간 변경(예: 18:30까지로)을 물어 답을 기다리는데 '근무 종료'를 누름
          → 굵게 '근무 시간 변경에 먼저 답해 주세요 ↑' (누르면 위 변경 카드로) + 무슨 변경인지 + '그래도 끝내려면 한 번 더' (막지는 않음 · 6초)
          0.25초 톡 · 움직임 줄이기면 없음 · 360px에서 줄마다 한 줄 · 종료 버튼 안내를 따로 받았으면(outAskedAt) 예전 안내 그대로 */}
      {confirmOut && !pending && askFirst && (
        <p className="animate-pop text-center text-sm text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-out-change-ask>
          <a href="#shift-ask" className="block font-semibold underline decoration-amber-300 underline-offset-2" data-out-change-ask-go>
            근무 시간 변경에 먼저 답해 주세요 <span aria-hidden>↑</span>
          </a>
          <span className="block text-xs">담당자가 {changeAskTo} 바꾸자고 했어요</span>
          <span className="block text-xs text-amber-800/80">그래도 끝내려면 한 번 더 눌러 주세요</span>
        </p>
      )}
      {early && !pending && !open && (
        <p className="text-center text-sm text-amber-700" data-early-start>
          <b className="block font-semibold">시작까지 {early} 남았어요</b>
          <span className="block text-xs">현장에 왔으면 한 번 더 눌러 주세요</span>
          {paidFrom && (
            <span className="block text-xs text-amber-800/80" data-early-paid>
              일찍 시작해도 급여는 {paidFrom}부터예요
            </span>
          )}
        </p>
      )}
      {/* ✏️ 정기 개선 2027-01-01 17:35: 누르고 기다리는 동안엔 위 안내(ClockWait)가 대신 보여서 숨김 (예전: {useLocation && !result && !geo && <p …>버튼을 누르면 현장 위치도 함께 기록돼요.</p>}) */}
      {useLocation && !result && !geo && !(pending && !stuck && (step === LOCATING || step === RECORDING)) && <p className="text-center text-xs text-mute">버튼을 누르면 현장 위치도 함께 기록돼요.</p>}
      <FormMessage state={result} />
      {/* ✏️ 정기 개선 2027-01-02 06:35 (새로 추가): '아직 종료하지 않은 근무'에 막혔으면 그 근무로 바로 가는 한 줄 (같은 화면이면 그 칸으로 · 아니면 내 근무로) */}
      {!open && !pending && !result?.ok && result?.openJob && <OpenWorkJump job={result.openJob} day={result.openDay} />}
      {/* ✏️ 정기 개선 2026-12-16 02:35 (새로 추가): '멀어서' 막혔으면 바로 아래 거리 막대 + 다음에 할 일 (근무 시작 전 · 처리 중엔 숨김) — 예전: 빨간 글 한 줄만 */}
      {!open && !pending && result?.gps && result.dist != null && result.radius != null && (
        <GpsGauge dist={result.dist} radius={result.radius} acc={acc} routeHref={routeHref} />
      )}
      {offline && !pending && (
        <button type="button" onClick={run} className="btn-gray btn-sm w-full">
          지금 다시 시도
        </button>
      )}
      {showAsk && !stuck && (
        <div
          ref={askBox}
          data-arrive-ask
          data-strong={gpsFails >= 2 ? '' : undefined}
          className={`animate-pop space-y-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700 ring-brand-100 ${gpsFails >= 2 ? 'ring-2 ring-brand-400' : 'ring-1'}`}
        >
          <p className="font-bold">{geo ? '위치를 켜기 어렵나요?' : '현장에 도착했는데 위치가 안 맞나요?'}</p>
          <p>
            {geo
              ? '현장에 도착했다면 담당자에게 요청해 주세요. 확인되면 지금 시각으로 출근 처리돼요.'
              : '실내나 지하에서는 위치가 멀게 잡힐 수 있어요. 담당자에게 요청하면 지금 시각으로 출근 처리해 줘요.'}
          </p>
          <button type="button" onClick={ask} disabled={asking} data-track="출근 확인 요청" className="btn-primary btn-sm disabled:opacity-60">
            {asking ? '요청 중…' : '담당자에게 출근 확인 요청'}
          </button>
          {asked?.error && <p className="font-semibold text-rose-600">{asked.error}</p>}
        </div>
      )}
      {/* 요청해 두고 기다리는 동안엔 접어 둠 (다시 눌러 막혔을 때만) */}
      {useLocation && geo && !pending && (!waiting || !!result) && <LocationHelp problem={geo} required={gpsRequired && !open} quiet={!!result?.gps} />}
    </div>
  )
}

/**
 * 지난 근무의 종료를 깜빡했을 때 (다음 날 열면 '근무 중 25시간'으로 보이던 것):
 * 예정 종료 시각으로 한 번에, 또는 실제로 끝난 시각을 골라 종료
 */
export function ForgotClockOut({
  attendanceId,
  dateLabel,
  startText,
  endText,
}: {
  attendanceId: string
  dateLabel: string
  startText: string
  endText: string
}) {
  const [state, action] = useActionState(closeForgotten.bind(null, attendanceId), null)
  const [custom, setCustom] = useState(false)
  return (
    <form action={action} className="space-y-3 rounded-xl bg-amber-50 px-4 py-3.5 text-amber-900 ring-1 ring-amber-200">
      <div>
        <p className="font-bold">⏰ {dateLabel} 근무 종료를 누르지 않았어요</p>
        <p className="mt-0.5 text-sm">
          {startText}에 시작한 근무가 아직 ‘근무 중’이에요. 끝난 시각을 알려 주세요.
        </p>
      </div>
      {!custom ? (
        <>
          <input type="hidden" name="end" value="planned" />
          <SubmitButton className="btn-primary w-full" pendingText="기록 중…">
            예정 종료 시각 {endText}에 끝났어요
          </SubmitButton>
          <button type="button" onClick={() => setCustom(true)} className="btn-gray btn-sm w-full">
            다른 시각에 끝났어요
          </button>
        </>
      ) : (
        <>
          <input type="hidden" name="end" value="custom" />
          <label className="block">
            <span className="label text-amber-900">실제로 끝난 시각</span>
            <input type="time" name="end_time" defaultValue={endText} required className="input bg-white" />
          </label>
          <p className="text-xs">
            예정 종료({endText})보다 늦게까지 일했다면 그 시간은 담당자와 서로 확인한 뒤 급여에 들어가요.
          </p>
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <button type="button" onClick={() => setCustom(false)} className="btn-gray">
              취소
            </button>
            <SubmitButton className="btn-primary" pendingText="기록 중…">
              이 시각으로 종료
            </SubmitButton>
          </div>
        </>
      )}
      <FormMessage state={state} />
      <p className="text-xs text-amber-800">입력하면 담당자에게도 알려져요.</p>
    </form>
  )
}

/**
 * ✏️ 새 기능 (사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게"): 근무 완료 카드 아래 '잘못 눌렀어요 · 다시 근무 중으로'.
 * 근무 종료를 누르고 UNDO_OUT_MIN(10)분 안에만 보임 (남은 시간 막대 · 시간이 지나면 사라짐 → 아래 '기록 정정 요청'으로) ·
 * 두 번 눌러야 되돌림 (4초 · 버튼 아래 줄어드는 막대) · 되돌리면 화면이 다시 '근무 중'으로 (서버가 다시 그림).
 * 나타날 때 0.25초 톡 · 움직임 줄이기면 막대·톡 없음
 */
export function UndoClockOut({ attendanceId, outAt, serverNow }: { attendanceId: string; outAt: string; serverNow: number }) {
  const total = UNDO_OUT_MIN * 60_000
  const [now, setNow] = useState(serverNow)
  const [armed, setArmed] = useState(0)
  const [pending, start] = useTransition()
  const [res, setRes] = useState<ClockResult | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 10_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(0), 4000)
    return () => clearTimeout(t)
  }, [armed])
  const left = Date.parse(outAt) + total - now
  if (!(left > 0) && !res?.error) return null
  const press = () => {
    if (!armed) {
      haptic(10)
      setArmed(Date.now())
      return
    }
    setArmed(0)
    start(async () => {
      setRes(null)
      try {
        const r = await undoClockOut(attendanceId)
        setRes(r)
        if (r.ok) haptic(15)
      } catch {
        setRes({ error: '인터넷 연결이 약해요. 신호가 잡히는 곳에서 다시 눌러 주세요.' })
      }
    })
  }
  const mins = Math.max(1, Math.ceil(left / 60_000))
  return (
    <div className="animate-pop space-y-1.5 [animation-duration:250ms] motion-reduce:animate-none" data-undo-out>
      {left > 0 && (
        <>
          <button
            type="button"
            onClick={press}
            disabled={pending}
            data-undo-out-btn={armed ? 'armed' : 'idle'}
            className={`relative flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-xl py-3 text-sm font-bold transition active:scale-[0.98] disabled:opacity-60 ${
              armed ? 'bg-amber-500 text-white' : 'bg-white text-brand-700 ring-1 ring-line'
            }`}
          >
            <span aria-hidden>↩</span>
            {pending ? '되돌리는 중…' : armed ? '한 번 더 누르면 다시 근무 중' : '잘못 눌렀어요 · 다시 근무 중으로'}
            {armed > 0 && !pending && (
              <span
                key={armed}
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-1 origin-left animate-grow bg-white/70 [animation-delay:0ms] [animation-direction:reverse] [animation-duration:4000ms] [animation-timing-function:linear] motion-reduce:hidden"
              />
            )}
          </button>
          <p className="flex items-center gap-2 px-1 text-xs text-mute">
            <span className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
              <span
                className="block h-full rounded-full bg-brand-300 transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${Math.min(100, Math.max(0, (left / total) * 100)).toFixed(1)}%` }}
                data-undo-out-bar
              />
            </span>
            <span className="shrink-0 tabular-nums" data-undo-out-left>
              {mins}분 안에만 되돌릴 수 있어요
            </span>
          </p>
        </>
      )}
      {res?.error && (
        <p className="animate-pop px-1 text-sm text-rose-600 [animation-duration:250ms] motion-reduce:animate-none" role="alert" data-undo-out-error>
          {res.error}
        </p>
      )}
    </div>
  )
}

/**
 * 오늘 기록이 잘못 찍혔을 때 (종료를 실수로 일찍 누름 등): 담당자에게 정정 요청.
 * 근무 완료 카드 아래에 작게 두고, 누르면 펼쳐짐
 */
/**
 * 일찍 끝났어도 시간 인정받기 (사용자 요청 2026-11-07): 오늘 근무를 예정 종료 시각보다 일찍 마쳤을 때
 * '근로조건대로 HH:MM까지 인정해 주세요' 요청 → 담당자가 승인하면 종료 시각이 예정 종료 시각으로 (정산에 그대로)
 */
export function FullTimeRequest({ attendanceId, endText, outText, sent }: { attendanceId: string; endText: string; outText: string; sent: string | null }) {
  const [state, action] = useActionState(requestFullTime.bind(null, attendanceId), null)
  const [open, setOpen] = useState(false)
  const done = state?.ok
  if (done || sent)
    return (
      <p className="animate-pop rounded-xl bg-violet-50 px-3.5 py-2.5 text-sm text-violet-900" role="status" data-full-time-sent>
        🙏 {done ?? <>{sent}에 <b>근로조건대로 {endText}까지</b> 인정을 요청했어요 · 담당자 확인 중</>}
      </p>
    )
  return (
    <div className="space-y-2 rounded-xl bg-bg px-3.5 py-3" data-full-time>
      <p className="text-sm">
        <b>예정({endText})보다 일찍 끝났어요</b>
        <span className="block text-xs text-sub">담당자가 일찍 보내 줬다면 근로조건대로 {endText}까지 인정을 요청할 수 있어요</span>
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn-soft w-full" data-full-time-open>
          {endText}까지 시간 인정받기
        </button>
      ) : (
        <form action={action} className="animate-pop space-y-2">
          <input name="reason" maxLength={100} className="input bg-white text-sm" placeholder="사유 (선택) 예: 비 때문에 일찍 마침" />
          <FormMessage state={state} />
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-gray">
              취소
            </button>
            <SubmitButton className="btn-primary" pendingText="보내는 중…" track="시간 인정 요청">
              담당자에게 요청하기
            </SubmitButton>
          </div>
          <p className="hint">
            승인되면 종료 {outText} → {endText}로 바뀌어요
          </p>
        </form>
      )}
    </div>
  )
}

export function FixRequest({
  attendanceId,
  workDate,
  inAt,
  outAt,
  inText,
  outText,
  sent,
  compact = false,
  far = null,
}: {
  attendanceId: string
  /** 지난 근무 화면의 날짜별 줄 안: 작은 글자 링크 ('이날 기록 정정 요청') */
  compact?: boolean
  /** ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 현장에서 많이 먼 곳에서 누른 쪽 (farPunch) — 있으면 정정 요청을 먼저 권함 */
  far?: { side: 'in' | 'out'; m: number } | null
  /** 근무 날 (YYYY-MM-DD) · 지금 기록된 출근·종료 (ISO) — 고른 시각을 서버와 같은 방식으로 바로 확인 */
  workDate: string
  inAt: string
  outAt: string
  inText: string
  outText: string
  /** 보내 놓고 아직 답을 못 받은 요청 */
  sent: { field: 'in' | 'out'; time: string; at: string } | null
}) {
  const [state, action] = useActionState(requestFix.bind(null, attendanceId), null)
  const [open, setOpen] = useState(false)
  // ✏️ 정기 개선 2026-12-16 14:35: 먼 곳에서 누른 쪽이 있으면 그 칸을 먼저 고름 (예전: 늘 'out' · outText)
  const [field, setField] = useState<'in' | 'out'>(far?.side ?? 'out')
  const [time, setTime] = useState(far?.side === 'in' ? inText : outText)
  const done = state?.ok
  // 보내기 전에 바로 확인 (인사이트: '아직 오지 않은 시각이에요'를 보낸 뒤에야 봄)
  // warn: 노란 테두리로 알림 · 아니면 '바꿀 시각을 골라 주세요'처럼 조용히 안내만 (둘 다 보내기 막음)
  const fixHint = ((): { warn: boolean; text: string } | null => {
    if (!/^\d{2}:\d{2}$/.test(time)) return { warn: false, text: '실제 시각을 골라 주세요' }
    if (time === (field === 'in' ? inText : outText)) return { warn: false, text: '지금 기록된 시각이에요 · 실제 시각으로 바꿔 주세요' }
    const want = fixTime(workDate, { field, time }, new Date(inAt)).getTime()
    if (want > Date.now() + 60_000) return { warn: true, text: `아직 오지 않은 시각이에요 · 지금 ${kstTime(new Date())}` }
    if (field === 'in' && want >= new Date(outAt).getTime()) return { warn: true, text: `출근은 종료(${outText})보다 앞이어야 해요` }
    return null
  })()
  // ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 고른 시각이 맞으면 '종료 18:00 → 17:30 · 근무 −30분'을 바로 보여 줌
  //   (기록된 시각 기준 분 차이만 · 금액은 말하지 않음 — 휴게·단위 계산은 담당자가 고친 뒤 정산에서)
  const fixDiff = (() => {
    if (fixHint) return null
    const cur = new Date(field === 'in' ? inAt : outAt).getTime()
    const want = fixTime(workDate, { field, time }, new Date(inAt)).getTime()
    const min = Math.round((want - cur) / 60_000)
    if (!min) return null
    // 출근을 앞당기거나 종료를 늦추면 근무가 늘어남
    const longer = field === 'in' ? min < 0 : min > 0
    return { from: field === 'in' ? inText : outText, longer, abs: Math.abs(min) }
  })()
  // 받침에 맞춰 을/를 ('시작을' · '종료를')
  const farWord = far?.side === 'in' ? '근무 시작을' : '근무 종료를'
  useEffect(() => {
    if (done) setOpen(false)
  }, [done])
  return (
    <div className="space-y-2">
      {done ? (
        <p className={`animate-pop bg-violet-50 font-semibold text-violet-800 ${compact ? 'rounded-lg px-2.5 py-1.5 text-xs' : 'rounded-xl px-3.5 py-2.5 text-sm'}`}>✏️ {done}</p>
      ) : (
        sent && (
          // 날짜별 줄 안에서는 작게 (목록이 무거워지지 않게)
          <p className={`bg-violet-50 text-violet-900 ${compact ? 'rounded-lg px-2.5 py-1.5 text-xs' : 'rounded-xl px-3.5 py-2.5 text-sm'}`}>
            ✏️ {sent.at}에 <b>실제 {sent.field === 'in' ? '출근' : '종료'} {sent.time}</b>(으)로 정정을 요청했어요 · 담당자 확인 중
          </p>
        )
      )}
      {/* ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 현장에서 많이 먼 곳에서 누른 기록 — 아직 정정 요청 전일 때만 (말은 아래 칸과 같게 '출근'·'종료')
          큰 화면: 빨간 상자 + '실제 종료 시각 알리기' (그 칸이 골라진 채 열림) · 지난 근무 줄 안: 작은 빨간 한 줄 */}
      {!open && far && !sent && !done && (
        compact ? (
          <p className="flex min-w-0 items-center gap-1 text-xs font-semibold text-rose-700" data-fix-far={far.side}>
            <Icon name="pin" className="shrink-0" />
            <span className="min-w-0 truncate">
              현장에서 약 {distText(far.m)} 먼 곳에서 {far.side === 'in' ? '출근' : '종료'} 누름
            </span>
          </p>
        ) : (
          <div className="animate-pop rounded-xl bg-rose-50 px-3.5 py-3 text-rose-900 [animation-duration:250ms] motion-reduce:animate-none" data-fix-far={far.side}>
            <p className="flex items-start gap-1.5 text-sm font-semibold break-keep">
              <Icon name="pin" className="mt-0.5 shrink-0 text-rose-600" />
              <span className="min-w-0">
                현장에서 약 <b className="tabular-nums">{distText(far.m)}</b> 떨어진 곳에서 <span className="whitespace-nowrap">{farWord}</span> 눌렀어요
              </span>
            </p>
            <p className="mt-0.5 pl-[1.4rem] text-xs text-rose-800 tabular-nums">
              기록된 {far.side === 'in' ? '출근' : '종료'} {far.side === 'in' ? inText : outText} · 실제와 다르면 알려 주세요
            </p>
            <button
              type="button"
              onClick={() => {
                setOpen(true)
                setField(far.side)
                setTime(far.side === 'in' ? inText : outText)
              }}
              className="mt-2.5 w-full rounded-lg bg-white py-2.5 text-sm font-bold text-rose-700 ring-1 ring-rose-200 transition active:scale-[0.99] motion-reduce:transition-none"
              data-fix-far-go
            >
              실제 {far.side === 'in' ? '출근' : '종료'} 시각 알리기
            </button>
          </div>
        )
      )}
      {!open ? (
        // ✏️ 정기 개선 2026-12-16 14:35: 위 빨간 상자가 있으면 큰 화면의 이 링크는 숨김 (같은 일을 하는 버튼이 둘이 되지 않게) — 예전: 늘 보임
        !(far && !sent && !done && !compact) && (
          <button
            type="button"
            onClick={() => {
              setOpen(true)
              setTime(field === 'in' ? inText : outText)
            }}
            className={compact ? 'tap text-xs font-semibold text-brand-600' : 'w-full text-center text-sm font-semibold text-sub underline underline-offset-4'}
            data-fix-open
          >
            {sent || done ? '다시 요청하기' : compact ? '이날 기록 정정 요청' : '시각이 잘못 찍혔나요? 정정 요청'}
          </button>
        )
      ) : (
        <form action={action} onReset={keepInputs} className="animate-pop space-y-3 rounded-xl bg-bg p-3.5">
          <p className="text-sm font-bold">어느 시각이 틀렸나요?</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['in', `출근 ${inText}`],
                ['out', `종료 ${outText}`],
              ] as const
            ).map(([v, label]) => (
              <label
                key={v}
                className={`cursor-pointer rounded-xl px-3 py-2.5 text-center text-sm font-bold ring-1 transition active:scale-95 ${
                  field === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-sub ring-line'
                }`}
              >
                <input
                  type="radio"
                  name="field"
                  value={v}
                  checked={field === v}
                  onChange={() => {
                    setField(v)
                    setTime(v === 'in' ? inText : outText)
                  }}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
          <label className="block">
            <span className="label">실제 {field === 'in' ? '출근' : '종료'} 시각</span>
            <input
              key={field}
              type="time"
              name="time"
              defaultValue={field === 'in' ? inText : outText}
              onInput={(e) => setTime(e.currentTarget.value)}
              required
              aria-invalid={fixHint?.warn ? true : undefined}
              aria-describedby={`fix-hint-${attendanceId}`}
              className={`input bg-white ${fixHint?.warn ? 'border-amber-400 ring-2 ring-amber-200' : ''}`}
            />
          </label>
          {fixHint && (
            <p
              id={`fix-hint-${attendanceId}`}
              className={`-mt-1.5 text-xs ${fixHint.warn ? 'font-semibold text-amber-700' : 'text-mute'}`}
              data-fix-hint={fixHint.warn ? 'warn' : 'note'}
              role="status"
            >
              {fixHint.text}
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 바뀌는 만큼 바로 보기 — 시각을 바꿀 때마다 살짝 튀어나옴 (움직임 줄이기면 그대로) */}
          {fixDiff && (
            <p
              key={`${field}-${time}`}
              id={`fix-hint-${attendanceId}`}
              className="-mt-1.5 flex animate-pop flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs tabular-nums [animation-duration:200ms] motion-reduce:animate-none"
              data-fix-diff={fixDiff.longer ? 'longer' : 'shorter'}
              role="status"
            >
              <span className="font-semibold text-ink">
                {field === 'in' ? '출근' : '종료'} <s className="font-normal text-mute">{fixDiff.from}</s> → {time}
              </span>
              <span className={`rounded-full px-1.5 py-px text-[11px] font-bold ${fixDiff.longer ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                근무 {fixDiff.longer ? '+' : '−'}
                {minutesText(fixDiff.abs)}
              </span>
            </p>
          )}
          <input name="reason" maxLength={100} className="input bg-white text-sm" placeholder="사유 (선택) 예: 실수로 종료를 일찍 눌렀어요" />
          <FormMessage state={state} />
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-gray">
              취소
            </button>
            <SubmitButton className="btn-primary" pendingText="보내는 중…" disabled={!!fixHint}>
              정정 요청 보내기
            </SubmitButton>
          </div>
          <p className="hint">담당자가 확인하고 고쳐 주면 알림이 와요. 직접 고칠 수는 없어요.</p>
        </form>
      )}
    </div>
  )
}

const LATE_CHOICES = [10, 20, 30, 60]

/**
 * 늦을 것 같을 때 담당자에게 알리기 (오늘 근무 카드, 출근 전).
 * 시작 전: '얼마나 늦을 것 같나요?' (시작에서 n분) · 시작 시각이 지났으면: '언제쯤 도착해요?' (지금부터 n분 뒤)
 * 고르는 칸마다 도착 예정 시각을 함께 보여 줌
 */
/**
 * ✏️ 늦어요·출근 확인 요청을 담당자가 봤는지 한 줄 (정기 개선 2026-11-26 19:35)
 * 답장이 왔으면 답장 글 (누르면 그 회사 문의함) → 읽었으면 '✓ 담당자가 읽었어요 · HH:MM' → 아직이면 '담당자가 아직 안 읽었어요'
 * (보내 놓고 '봤나?' 하며 전화하거나 같은 알림을 또 보내지 않게 · 바뀐 줄만 톡 나타남)
 */
export type Seen = { readAt: string | null; reply: string | null; href: string }
export function SeenLine({ seen, className = '' }: { seen: Seen; className?: string }) {
  if (seen.reply) {
    return (
      <Link
        href={seen.href}
        className={`flex min-w-0 animate-pop items-center gap-1.5 font-semibold transition-opacity [animation-duration:250ms] active:opacity-60 ${className}`}
        data-told-seen="reply"
      >
        <Icon name="chat" className="shrink-0" />
        <span className="truncate">담당자: {seen.reply}</span>
        <span aria-hidden className="shrink-0">›</span>
      </Link>
    )
  }
  return seen.readAt ? (
    <p className={`flex animate-pop items-center gap-1 font-semibold text-emerald-700 [animation-duration:250ms] ${className}`} data-told-seen="read">
      ✓ 담당자가 읽었어요 · {seen.readAt}
    </p>
  ) : (
    <p className={`opacity-75 ${className}`} data-told-seen="unread">
      담당자가 아직 안 읽었어요
    </p>
  )
}

export function LateNotice({
  jobId,
  sent,
  startAt,
  started,
  stress = false,
  seen = null,
}: {
  jobId: string
  sent: { minutes: number; eta: string; at: string } | null
  /** 오늘 근무 시작 시각 (ISO) */
  startAt: string
  /** 화면을 그릴 때 이미 시작 시각이 지났는지 */
  started: boolean
  /** 시작 뒤에 확정돼 지금 오는 중일 사람: 아직 안 알렸으면 '도착 시간 알리기'를 눈에 띄게 (확정 알림이 여기를 가리킴) */
  stress?: boolean
  /** ✏️ 보낸 알림을 담당자가 읽었는지·답장 (정기 개선 2026-11-26 19:35) */
  seen?: Seen | null
}) {
  const [state, action, pending] = useActionState(notifyLate.bind(null, jobId), null)
  const [openForm, setOpenForm] = useState(false)
  const [minutes, setMinutes] = useState(sent && LATE_CHOICES.includes(sent.minutes) ? sent.minutes : 10)
  // 도착 예정 시각의 기준 (칸을 연 때 · 서버도 '지금과 시작 중 늦은 때'에서 더함)
  const [base, setBase] = useState(0)
  const done = state?.ok
  useEffect(() => {
    if (done) setOpenForm(false)
  }, [done])
  const open = () => {
    setBase(Math.max(Date.now(), Date.parse(startAt)))
    setOpenForm(true)
  }
  const arrive = (m: number) => (base ? kstTime(new Date(base + m * 60_000)) : '')
  return (
    <div className="space-y-2">
      {sent && !state && (
        <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" data-late-sent>
          <p>
            🕒 {sent.at}에 담당자에게 <b>약 {minutesText(sent.minutes)} 늦음</b>(도착 예정 {sent.eta})을 알렸어요.
          </p>
          {/* ✏️ 담당자가 봤는지·답장 (정기 개선 2026-11-26 19:35) */}
          {seen && <SeenLine seen={seen} className="mt-1 text-xs" />}
        </div>
      )}
      {!openForm ? (
        <button
          type="button"
          onClick={open}
          className={`btn-sm w-full ${stress && !sent && !done ? 'btn bg-amber-100 text-amber-900 ring-1 ring-amber-300' : 'btn-gray'}`}
          data-late-open={started ? 'started' : 'before'}
          data-late-stress={stress && !sent && !done ? '' : undefined}
        >
          🕒 {started ? (sent || done ? '도착 시간 다시 알리기' : '가는 중이에요 · 도착 시간 알리기') : sent || done ? '늦는 시간 다시 알리기' : '늦을 것 같아요 · 담당자에게 알리기'}
        </button>
      ) : (
        <form action={action} className="animate-pop space-y-3 rounded-xl bg-bg p-3.5">
          <p className="text-sm font-bold">{started ? '언제쯤 도착해요?' : '얼마나 늦을 것 같나요?'}</p>
          <div className="grid grid-cols-4 gap-1.5" data-late-choices>
            {LATE_CHOICES.map((m) => (
              <label
                key={m}
                className={`flex cursor-pointer flex-col items-center rounded-xl py-2 text-center ring-1 transition active:scale-95 ${
                  minutes === m ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-sub ring-line'
                }`}
              >
                <input type="radio" name="minutes" value={m} checked={minutes === m} onChange={() => setMinutes(m)} className="sr-only" />
                <span className="text-sm font-bold whitespace-nowrap">
                  {m === 60 ? '1시간' : `${m}분`}
                  {started && ' 뒤'}
                </span>
                {/* 이 칸을 고르면 도착 예정 시각 (고른 칸은 톡) */}
                <span key={minutes === m ? 'on' : 'off'} className={`text-[11px] tabular-nums ${minutes === m ? 'animate-pop text-white/90' : 'text-mute'}`} data-late-eta={arrive(m)}>
                  {arrive(m)}
                </span>
              </label>
            ))}
          </div>
          <input name="reason" maxLength={100} className="input py-2.5 text-sm" placeholder="사유 (선택) 예: 버스 지연" />
          <div className="flex gap-2">
            <SubmitButton className="btn-primary btn-sm flex-1" pendingText="보내는 중…">
              담당자에게 알리기
            </SubmitButton>
            <button type="button" onClick={() => setOpenForm(false)} className="btn-gray btn-sm">
              닫기
            </button>
          </div>
        </form>
      )}
      <FormMessage state={state} />
    </div>
  )
}

/** 서명으로 받을 최소 길이 (px · 점 하나·짧은 선은 안 됨) */
const MIN_INK = 40
/** ✏️ 정기 개선 2026-12-06 11:35: '다시 쓰기' 뒤 되돌릴 수 있는 시간 */
const UNDO_MS = 6000

export function SignaturePad({
  name,
  reuse = null,
  invalid = false,
  onDrawn,
  onCleared, // ✏️ 정기 개선 2026-12-30 08:35: '다시 쓰기'로 지웠을 때 알림 (서명 단계 칩이 다시 '남음'으로) — 예전: 없음
}: {
  name: string
  /** 앞 서류에 방금 한 서명 (있으면 '같은 서명 쓰기') */
  reuse?: string | null
  /** 서명 없이 제출하려 했을 때: 빨간 테두리 + 안내 */
  invalid?: boolean
  /** 서명이 생기면 (그리기·같은 서명 쓰기) */
  onDrawn?: () => void
  /** ✏️ 정기 개선 2026-12-30 08:35: 서명을 지우면 ('다시 쓰기') */
  onCleared?: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const drawing = useRef(false)
  const [empty, setEmpty] = useState(true)
  // 그린 길이(px): 한 번 톡 누른 점이나 아주 짧은 선은 서명으로 받지 않음 (인사이트: 서명란을 여러 번 톡톡 누름)
  const ink = useRef(0)
  const last = useRef<{ x: number; y: number } | null>(null)
  const [short, setShort] = useState(false)
  // 손가락을 대고 있는 동안 서명란 테두리를 브랜드 색으로 (그리고 있다는 느낌)
  const [active, setActive] = useState(false)
  // ✏️ 정기 개선 2026-12-06 11:35: '다시 쓰기'를 잘못 눌러도 6초 안에 '되돌리기' (지우기 전 그림·값을 잠깐 남겨 둠) — 예전: 누르면 바로 지워지고 끝
  const saved = useRef<{ img: ImageData; value: string; ink: number; empty: boolean; short: boolean } | null>(null)
  const [undoKey, setUndoKey] = useState(0)
  // 쓴 글씨가 0.2초에 흐려지며 지워짐 (흰 막이 덮임 · 움직임 줄이기면 바로)
  const [wiping, setWiping] = useState(false)
  const wipeTimer = useRef(0)
  // ✏️ 정기 개선 2026-12-30 09:35 (새로 추가): '크게 쓰기' — 넓은 칸에 쓴 서명을 이 서명란에 옮김 + 옮긴 뒤 '✓ 옮겼어요' 줄(4초)·초록 테두리(0.9초)
  const [big, setBig] = useState(false)
  const bigBtn = useRef<HTMLButtonElement>(null)
  const [moved, setMoved] = useState(0)
  const [landed, setLanded] = useState(false)
  // 버튼 자리: 서명 칸 제목 줄 오른쪽 ([data-sign-big-slot]) — 없으면 아래 버튼 줄 (undefined = 아직 찾는 중)
  const [bigSlot, setBigSlot] = useState<HTMLElement | null | undefined>(undefined)
  useEffect(() => {
    setBigSlot(padRef.current?.closest('form')?.querySelector<HTMLElement>('[data-sign-big-slot]') ?? null)
  }, [])
  useEffect(() => {
    if (!moved) return
    const a = window.setTimeout(() => setLanded(false), 900)
    const b = window.setTimeout(() => setMoved(0), 4000)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [moved])
  // 흐려지는 중(0.2초)에 다시 쓰거나 되돌리면: 남은 지우기를 바로 끝내거나 취소 (새 글씨·되돌린 서명이 지워지지 않게)
  const stopWipe = (finish: boolean) => {
    if (!wipeTimer.current) return
    window.clearTimeout(wipeTimer.current)
    wipeTimer.current = 0
    if (finish) {
      const c = canvasRef.current
      c?.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    }
    setWiping(false)
  }
  useEffect(() => {
    if (!undoKey) return
    const t = window.setTimeout(() => {
      saved.current = null
      setUndoKey(0)
    }, UNDO_MS)
    return () => window.clearTimeout(t)
  }, [undoKey])
  const dropUndo = () => {
    if (!saved.current) return
    saved.current = null
    setUndoKey(0)
  }
  const restore = () => {
    const s = saved.current
    const c = canvasRef.current
    if (!s || !c) return
    stopWipe(false)
    c.getContext('2d')!.putImageData(s.img, 0, 0)
    inputRef.current!.value = s.value
    ink.current = s.ink
    setShort(s.short)
    setEmpty(s.empty)
    saved.current = null
    setUndoKey(0)
    if (!s.empty) onDrawn?.()
  }
  // 서명란이 화면에 보이는 동안 아래 탭을 내림 (html[data-signing] · globals.css): 아래쪽까지 그리다 탭을 눌러 다른 화면으로 가는 일 막기
  const padRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = padRef.current
    const root = document.documentElement
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) root.setAttribute('data-signing', '')
      else root.removeAttribute('data-signing')
    }, { threshold: 0.25 })
    io.observe(el)
    return () => {
      io.disconnect()
      root.removeAttribute('data-signing')
    }
  }, [])

  // 앞 서류와 같은 서명: 그 그림을 서명란에 그대로 놓고 같은 이미지로 제출
  const applySaved = () => {
    if (!reuse) return
    const img = new Image()
    img.onload = () => {
      const c = canvasRef.current!
      const r = c.getBoundingClientRect()
      const ctx = c.getContext('2d')!
      ctx.clearRect(0, 0, r.width, r.height)
      const k = Math.min(r.width / img.width, r.height / img.height)
      ctx.drawImage(img, (r.width - img.width * k) / 2, (r.height - img.height * k) / 2, img.width * k, img.height * k)
      inputRef.current!.value = reuse
      ink.current = MIN_INK
      setShort(false)
      setEmpty(false)
      onDrawn?.()
    }
    img.src = reuse
  }

  useEffect(() => {
    const c = canvasRef.current!
    const ratio = window.devicePixelRatio || 1
    const rect = c.getBoundingClientRect()
    c.width = rect.width * ratio
    c.height = rect.height * ratio
    const ctx = c.getContext('2d')!
    ctx.scale(ratio, ratio)
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#111'
  }, [])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  // ✏️ 정기 개선 2026-12-30 09:35 (새로 추가): 크게 쓴 서명에서 글씨 있는 자리만 잘라 이 칸 가운데에 맞춰 넣고, 그 그림을 제출 값으로 (그 밖의 흐름은 직접 그린 것과 같음)
  const fromBig = (b: BigInk) => {
    const c = canvasRef.current
    if (!c) return
    stopWipe(true)
    dropUndo()
    const r = c.getBoundingClientRect()
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, r.width, r.height)
    const pad = 10
    const k = Math.min((r.width - pad * 2) / b.box.w, (r.height - pad * 2) / b.box.h, 1)
    const w = b.box.w * k
    const h = b.box.h * k
    ctx.drawImage(b.canvas, b.box.x * b.ratio, b.box.y * b.ratio, b.box.w * b.ratio, b.box.h * b.ratio, (r.width - w) / 2, (r.height - h) / 2, w, h)
    ink.current = Math.max(MIN_INK, b.ink * k)
    setShort(false)
    setEmpty(false)
    exportImage()
    onDrawn?.()
    setBig(false)
    setMoved(Date.now())
    setLanded(true)
    bigBtn.current?.focus()
  }

  const exportImage = () => {
    const c = canvasRef.current!
    const out = document.createElement('canvas')
    const w = 500
    out.width = w
    out.height = Math.round((c.height / c.width) * w)
    out.getContext('2d')!.drawImage(c, 0, 0, out.width, out.height)
    inputRef.current!.value = out.toDataURL('image/png')
  }

  return (
    <div ref={padRef} data-sign-pad data-invalid={invalid && empty ? '' : undefined} data-sign-short={short && empty ? '' : undefined}>
      <div className="relative">
        <canvas
          ref={canvasRef}
          // ✏️ 정기 개선 2026-12-30 09:35: 크게 쓴 서명을 옮긴 직후 0.9초는 초록 테두리 (landed) — 그 밖에는 예전 그대로
          className={`h-44 w-full touch-none rounded-xl border-2 bg-white transition-colors duration-200 ${
            landed ? 'border-solid border-emerald-400 ring-4 ring-emerald-100' : active ? 'border-solid border-brand-400' : `border-dashed ${invalid && empty ? 'border-rose-400' : short && empty ? 'border-amber-400' : 'border-line'}`
          }`}
          data-sign-landed={landed ? '' : undefined}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            // ✏️ 정기 개선 2026-12-06 11:35: 새로 쓰기 시작하면 '되돌리기'는 사라짐 (새 글씨를 덮어쓰지 않게)
            stopWipe(true)
            dropUndo()
            drawing.current = true
            setActive(true)
            const ctx = e.currentTarget.getContext('2d')!
            const p = point(e)
            last.current = p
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
            ctx.lineTo(p.x, p.y)
            ctx.stroke()
          }}
          onPointerUp={() => {
            if (!drawing.current) return
            drawing.current = false
            last.current = null
            setActive(false)
            // 아직 너무 짧으면 서명으로 받지 않음 (그린 건 그대로 두고 이어서 쓰게)
            if (ink.current < MIN_INK) {
              setShort(true)
              return
            }
            setShort(false)
            setEmpty(false)
            exportImage()
            onDrawn?.()
          }}
          onPointerCancel={() => {
            drawing.current = false
            last.current = null
            setActive(false)
          }}
        />
        {/* ✏️ 정기 개선 2026-12-06 11:35: '다시 쓰기' — 흰 막이 0.2초에 덮이며 지워짐 (테두리는 그대로) */}
        {wiping && <span aria-hidden data-sign-wipe className="pointer-events-none absolute inset-[2px] rounded-[10px] bg-white [animation:sign-wipe_0.2s_ease-out_both]" />}
        {empty ? (
          !short && (
            <span className={`pointer-events-none absolute inset-0 grid place-items-center ${invalid ? 'font-semibold text-rose-600' : 'text-mute'}`}>
              {invalid ? '손가락으로 여기에 서명해 주세요' : '여기에 서명해 주세요'}
            </span>
          )
        ) : (
          <span className="badge pointer-events-none absolute top-2 right-2 animate-pop bg-emerald-50 text-emerald-700">서명됨 ✓</span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
        {short && empty && (
          <p className="mr-auto animate-pop text-sm font-semibold text-amber-700" role="status" data-sign-short-hint>
            조금 더 길게 이름을 써 주세요
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-30 09:35 (새로 추가): 크게 쓴 서명을 옮긴 뒤 4초 동안 한 줄 (0.25초 톡 · 움직임 줄이기면 바로) */}
        {moved > 0 && !empty && !undoKey && (
          <p key={moved} className="mr-auto animate-pop text-sm font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" role="status" data-sign-moved>
            ✓ 크게 쓴 서명을 옮겼어요
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-06 11:35: 지운 뒤 6초 동안 '되돌리기' (아래 막대가 줄어듦 · 움직임 줄이기면 막대 없음) — 그동안 '같은 서명 쓰기'는 잠깐 숨김 */}
        {undoKey ? (
          <button
            key={undoKey}
            type="button"
            onClick={restore}
            aria-label="지운 서명 되돌리기"
            className="btn-soft btn-sm relative mr-auto animate-pop overflow-hidden [animation-duration:200ms] motion-reduce:animate-none"
            data-sign-undo
          >
            ↩ 되돌리기
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-grow bg-brand-400/70 [animation-delay:0ms] [animation-direction:reverse] [animation-timing-function:linear] motion-reduce:hidden"
              style={{ animationDuration: `${UNDO_MS}ms` }}
            />
          </button>
        ) : (
          reuse &&
          empty && (
            <button type="button" onClick={applySaved} className="btn-soft btn-sm mr-auto">
              ✍️ 앞 서류와 같은 서명 쓰기
            </button>
          )
        )}
        {/* ✏️ 정기 개선 2026-12-30 09:35 (새로 추가): 서명란이 작아 쓰기 힘들 때 — 화면 아래에서 넓은 칸이 올라옴.
            버튼은 제목 줄 오른쪽 자리에 놓음 (아래 줄은 예전 그대로 — 360px에서 안내 글·버튼이 두 줄로 밀리지 않게) · 자리가 없으면 여기에 */}
        {(() => {
          const btn = (
            <button ref={bigBtn} type="button" className="btn-soft btn-sm" onClick={() => setBig(true)} aria-haspopup="dialog" data-sign-big-open>
              크게 쓰기
            </button>
          )
          return bigSlot ? createPortal(btn, bigSlot) : bigSlot === null ? btn : null
        })()}
        <button
          type="button"
          className="btn-gray btn-sm"
          onClick={() => {
            const c = canvasRef.current!
            const ctx = c.getContext('2d')!
            // ✏️ 정기 개선 2026-12-06 11:35: 쓴 게 있으면 지우기 전 그림·값을 6초 동안 남겨 둠 ('되돌리기') — 예전: 바로 지우고 끝
            stopWipe(true)
            const had = ink.current > 0
            if (had) {
              saved.current = { img: ctx.getImageData(0, 0, c.width, c.height), value: inputRef.current!.value, ink: ink.current, empty, short }
              setUndoKey(Date.now())
            }
            inputRef.current!.value = ''
            ink.current = 0
            setShort(false)
            setEmpty(true)
            onCleared?.() // ✏️ 정기 개선 2026-12-30 08:35
            if (had && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              setWiping(true)
              wipeTimer.current = window.setTimeout(() => stopWipe(true), 200)
            } else ctx.clearRect(0, 0, c.width, c.height)
          }}
        >
          다시 쓰기
        </button>
      </div>
      <input ref={inputRef} type="hidden" name={name} />
      {/* ✏️ 정기 개선 2026-12-30 09:35 (새로 추가): '크게 쓰기' 넓은 칸 (body에 붙음) — 닫으면 '크게 쓰기' 버튼으로 포커스 */}
      {big && (
        <BigSign
          minInk={MIN_INK}
          onClose={() => {
            setBig(false)
            bigBtn.current?.focus()
          }}
          onDone={fromBig}
        />
      )}
    </div>
  )
}

/**
 * 긴 서류를 휴대폰으로 볼 때: 서명란이 화면에 안 보이는 동안 아래에 '서명하러 가기' 버튼 (누르면 서명란으로)
 */
export function JumpToSign() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = document.getElementById('sign')
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { rootMargin: '0px 0px -10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  if (!show) return null
  // 화면 전환 효과(transform) 안에서는 fixed가 화면이 아니라 그 상자 기준이 되므로 body에 붙임
  return createPortal(
    <button
      type="button"
      onClick={() => document.getElementById('sign')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      data-vv="pin"
      className="no-print fixed inset-x-4 bottom-[calc(var(--tabbar-space)+10px)] z-30 mx-auto max-w-md animate-pop rounded-2xl bg-brand-600 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-600/30 active:scale-[0.98] sm:bottom-6"
    >
      ✍️ 다 읽었어요 · 서명하러 가기 ↓
    </button>,
    document.body,
  )
}

const noSubscribe = () => () => {}
/**
 * 서명할 서류를 읽는 동안 머리글 바로 아래 얇은 막대가 읽은 만큼 채워짐 (얼마나 남았는지 보이게).
 * 스크롤에 맞춰 CSS만으로 움직임(globals.css '.read-progress') — 지원하지 않는 브라우저에선 안 보임.
 * 화면 전환 효과(transform) 안에서는 fixed가 그 상자 기준이 되므로 body에 붙임
 */
export function ReadProgress() {
  const client = useSyncExternalStore(noSubscribe, () => true, () => false)
  if (!client) return null
  return createPortal(<div aria-hidden data-read-progress data-vv="pin" className="read-progress no-print" />, document.body)
}

/** 이 기기에서 방금 한 서명 (서류가 여러 건이면 같은 서명을 다시 그리지 않게). 같은 계정·30분 안에만 */
const LAST_SIGNATURE = 'hw-last-signature'
const REUSE_MS = 30 * 60_000

export function SignForm({ docId, title, userId }: { docId: string; title: string; userId: string }) {
  const [state, action] = useActionState(signDocument.bind(null, docId), null)
  const [saved, setSaved] = useState<string | null>(null)
  // 서명 없이 '제출'을 누르면 서버까지 가지 않고 바로 서명란으로 (빨간 테두리 · 흔들림)
  const [needSign, setNeedSign] = useState(false)
  // 동의 체크 없이 '제출'을 누르면: 휴대폰 브라우저 기본 말풍선(앱마다 모양·말이 다름) 대신 체크 칸을 흔들고 바로 아래 안내
  const [needAgree, setNeedAgree] = useState(false)
  // ✏️ 정기 개선 2026-12-30 08:35: 제출 버튼 위 '남은 것' 칩용 (서명했는지 · 동의 체크했는지) + 처음 서명하면 동의 칸 테두리 0.6초 (다음 할 일) — 예전: 없음
  const [signed, setSigned] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [nudge, setNudge] = useState(false)
  const nudgeTimer = useRef(0)
  useEffect(() => {
    // 뒤로 가기로 돌아와 브라우저가 체크를 남겨 둔 경우도 맞춤
    const box = document.querySelector<HTMLInputElement>('#sign input[name=agree]')
    if (box?.checked) setAgreed(true)
    return () => window.clearTimeout(nudgeTimer.current)
  }, [])
  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(LAST_SIGNATURE) ?? 'null') as { u?: string; at?: number; data?: string } | null
      if (v?.u === userId && typeof v.at === 'number' && Date.now() - v.at < REUSE_MS && v.data?.startsWith('data:image/png;base64,')) setSaved(v.data)
      else sessionStorage.removeItem(LAST_SIGNATURE)
    } catch {}
  }, [userId])
  return (
    <form
      action={action}
      onReset={keepInputs}
      onSubmit={(e) => {
        const sig = new FormData(e.currentTarget).get('signature')
        if (!(typeof sig === 'string' && sig.startsWith('data:image/png;base64,'))) {
          e.preventDefault()
          setNeedSign(true)
          haptic([20, 40, 20])
          const pad = e.currentTarget.querySelector<HTMLElement>('[data-sign-pad]')
          if (pad) {
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
            pad.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
            pad.classList.remove('animate-shake')
            void pad.offsetWidth
            pad.classList.add('animate-shake')
          }
          return
        }
        const agree = e.currentTarget.querySelector<HTMLInputElement>('input[name=agree]')
        if (agree && !agree.checked) {
          e.preventDefault()
          setNeedAgree(true)
          haptic([20, 40, 20])
          const box = e.currentTarget.querySelector<HTMLElement>('[data-sign-agree]')
          if (box) {
            box.classList.remove('animate-shake')
            void box.offsetWidth
            box.classList.add('animate-shake')
          }
          agree.focus({ preventScroll: true })
          return
        }
        try {
          sessionStorage.setItem(LAST_SIGNATURE, JSON.stringify({ u: userId, at: Date.now(), data: sig }))
        } catch {}
      }}
      id="sign"
      // 확인은 위 onSubmit에서 (서명 → 동의 차례로 · 기본 말풍선 대신 화면 안내)
      noValidate
      className="card no-print scroll-mt-20 space-y-4"
    >
      {/* ✏️ 정기 개선 2026-12-30 09:35: 제목 줄 오른쪽에 '크게 쓰기' 버튼 자리 (SignaturePad가 놓음 · 줄 높이는 그대로) — 예전: 제목(h2) 한 줄만 */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">근로자 서명</h2>
        <span className="-my-1 inline-flex" data-sign-big-slot />
      </div>
      <SignaturePad
        name="signature"
        reuse={saved}
        invalid={needSign}
        // ✏️ 정기 개선 2026-12-30 08:35: 지우면 '서명' 칩이 다시 남음으로
        onCleared={() => setSigned(false)}
        onDrawn={() => {
          setNeedSign(false)
          // ✏️ 정기 개선 2026-12-30 08:35: 처음 서명했고 동의 칸이 비어 있으면 그 칸 테두리를 잠깐 (0.6초 · 색만 0.2초에 바뀜)
          const box = document.querySelector<HTMLInputElement>('#sign input[name=agree]')
          if (!signed && box && !box.checked) {
            window.clearTimeout(nudgeTimer.current)
            setNudge(true)
            nudgeTimer.current = window.setTimeout(() => setNudge(false), 600)
          }
          setSigned(true)
          // 그린 서명을 '바뀐 값'으로 알림 → 제출 전에 다른 화면으로 나가려 하면 한 번 멈춤 (아래 UnsavedBar)
          document.getElementById('sign')?.dispatchEvent(new Event('input', { bubbles: true }))
        }}
      />
      {/* 실수 막기: 서명을 그려 놓고 아래 탭 등을 잘못 누르면 서명이 사라짐 → 한 번 멈추고 '한 번 더 누르면 나가요' */}
      <UnsavedBar formId="sign" state={state} bar={false} warnText="서명 제출 전이에요 · 한 번 더 누르면 나가요" />
      <div className="space-y-1.5">
        <label
          data-sign-agree
          // ✏️ 정기 개선 2026-12-30 08:35: 처음 서명한 직후 브랜드색 바깥 테두리 (자리 안 밀림 · 움직임 줄이기면 색 전환 없이) — 예전: 빨간 안내 때만 테두리
          className={`flex items-start gap-2.5 rounded-xl text-sm transition-colors duration-200 motion-reduce:transition-none ${needAgree ? '-mx-2 bg-rose-50 px-2 py-2 ring-1 ring-rose-300' : `outline-2 outline-offset-4 ${nudge ? 'outline-brand-400' : 'outline-transparent'}`}`}
          data-agree-nudge={nudge ? '' : undefined}
        >
          <input
            type="checkbox"
            name="agree"
            className="mt-0.5 size-5 shrink-0 accent-brand-600"
            required
            aria-invalid={needAgree || undefined}
            aria-describedby={needAgree ? 'sign-agree-hint' : undefined}
            onChange={(e) => {
              if (e.currentTarget.checked) setNeedAgree(false)
              setAgreed(e.currentTarget.checked) // ✏️ 정기 개선 2026-12-30 08:35 (예전: 체크하면 빨간 안내만 끔)
            }}
          />
          <span>위 「{title}」 내용을 모두 읽고 이해했으며, 전자서명으로 체결(제출)하는 데 동의합니다.</span>
        </label>
        {needAgree && (
          <p id="sign-agree-hint" role="alert" className="animate-pop text-sm font-semibold text-rose-600" data-sign-agree-hint>
            위 동의 칸에 체크해야 제출할 수 있어요
          </p>
        )}
      </div>
      {/* ✏️ 정기 개선 2026-12-30 08:35: 제출 전에 남은 것 한눈에 (✍️ 서명 · ☑️ 동의) — 예전: 없음 (누른 뒤에야 빠진 것을 알려 줌) */}
      <SignReady signed={signed} agreed={agreed} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3.5 text-base" pendingText="제출 중…">
        서명하고 제출하기
      </SubmitButton>
    </form>
  )
}

/**
 * ✏️ 정기 개선 2026-12-30 08:35 새 부품: 서명 제출 버튼 바로 위 '남은 것' 한 줄.
 * 남은 칩(✍️ 서명 · ☑️ 동의)을 누르면 그 칸으로 (서명란은 가운데로 · 동의 칸은 커서) · 끝난 칩은 초록 ✓로 톡(0.25초)
 * 둘 다 끝나면 칩 대신 '✓ 서명·동의 끝 · 제출만 남았어요' 한 줄 (톡 0.25초) · 움직임 줄이기면 톡·부드러운 스크롤 없음
 * 확인은 그대로 화면에서만 (서버 서명 처리·검사는 바뀌지 않음)
 */
function SignReady({ signed, agreed }: { signed: boolean; agreed: boolean }) {
  const left = (signed ? 0 : 1) + (agreed ? 0 : 1)
  const go = (sel: string, focus: boolean) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = e.currentTarget.form?.querySelector<HTMLElement>(sel)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    if (focus) el.focus({ preventScroll: true })
  }
  if (!left)
    return (
      <p data-sign-ready="0" role="status" className="animate-[pop_0.25s_var(--ease-spring)_both] text-sm font-bold text-emerald-700 motion-reduce:animate-none">
        ✓ 서명·동의 끝 · 제출만 남았어요
      </p>
    )
  const chip = (key: 'sign' | 'agree', done: boolean, icon: string, label: string, onClick: (e: React.MouseEvent<HTMLButtonElement>) => void) =>
    done ? (
      <span key={key} data-step={key} data-done="" className="inline-flex animate-[pop_0.25s_var(--ease-spring)_both] items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 motion-reduce:animate-none">
        ✓ {label}
      </span>
    ) : (
      <button key={key} type="button" data-step={key} onClick={onClick} className="inline-flex items-center rounded-full bg-bg px-2.5 py-1 text-xs font-semibold text-sub ring-1 ring-line transition-transform duration-150 active:scale-95 motion-reduce:transition-none">
        {icon} {label}
      </button>
    )
  return (
    <div data-sign-ready={left} className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold text-mute">남은 것 {left}개</span>
      {chip('sign', signed, '✍️', '서명', go('[data-sign-pad]', false))}
      {chip('agree', agreed, '☑️', '동의 체크', go('input[name=agree]', true))}
    </div>
  )
}

/** 내 정보 '정보 채우기'에서 바로 가는 칸 (주소 끝 #이름) */
const PROFILE_FIELDS = ['bank_account', 'emergency_phone', 'address'] as const
type ProfileField = (typeof PROFILE_FIELDS)[number]

/**
 * 급여 계좌·연락 정보. 칸마다 이름표를 붙여 값이 채워져 있어도 무슨 칸인지 보이게.
 * 아직 비어 있는 꼭 필요한 칸(need: 계좌번호·주소)은 노란 테두리 — 쓰기 시작하면 바로 사라짐.
 * '정보 채우기'에서 누르고 오면(#bank_account 등) 그 칸을 화면 가운데로 옮기고 커서
 */
export function ProfileForm({
  initial,
  need = [],
  ownName,
  ownPhone,
  payWord = '급여',
  waiting,
  owed,
}: {
  initial: { address: string; emergency_phone: string; bank_name: string; bank_account: string; account_holder: string }
  /**
   * ✏️ 정기 개선 2026-12-04 22:36: 아직 지급 전인 근무가 있는 회사 ('○○' · '○○ 외 2곳')와 건수 —
   * 이미 있던 계좌의 번호·은행을 바꾸는 동안 '저장하면 ○○에 알려요 · 지급 전 n건' 한 줄 (저장하면 서버가 그 회사에만 알림)
   */
  owed?: { to: string; n: number }
  /** 계좌 등록을 요청한 회사 ('○○' · '○○ 외 2곳') — 계좌가 없는 동안 한 줄로 (정기 개선 2026-11-26 05:35) */
  waiting?: string
  /** 전문가·외주 업체는 '대금' (위 정보 채우기 칸 '대금 계좌'와 같은 말) */
  payWord?: '급여' | '대금'
  need?: ProfileField[]
  /** 알바: 예금주가 이 이름과 다르면 바로 알려 줌 (전문가·업체는 상호 계좌도 써서 안 봄) */
  ownName?: string
  /** ✏️ 정기 개선 2026-12-10 09:35: 내 휴대폰 번호 — 비상연락처에 내 번호를 쓰면 바로 알려 줌 (현장에서 나와 연락이 안 될 때 거는 번호라 내 번호면 소용없음) · 예전: 없음 */
  ownPhone?: string | null
}) {
  const [state, action] = useActionState(updateProfile, null)
  const ref = useRef<HTMLFormElement>(null)
  const [acct, setAcct] = useState(initial.bank_account)
  // ✏️ 정기 개선 2026-12-04 22:36: 은행도 따라감 (계좌 변경 한 줄 · 서버와 같은 기준: 번호 숫자나 은행이 바뀜)
  const [bank, setBank] = useState(initial.bank_name)
  const acctDigits = acct.replace(/\D/g, '').length
  const acctReady = acctDigits >= 10 && acctDigits <= 16
  // ✏️ 정기 개선 2026-12-10 09:35: 비상연락처가 내 번호와 같은지 (숫자만 · +82는 0으로 · 9자리 이상일 때만) · 예전: 없음
  const [emer, setEmer] = useState(initial.emergency_phone)
  const telDigits = (v: string | null | undefined) => {
    const d = (v ?? '').replace(/\D/g, '')
    return d.startsWith('82') && d.length >= 11 ? `0${d.slice(2)}` : d
  }
  const emerSelf = !!ownPhone && telDigits(emer).length >= 9 && telDigits(emer) === telDigits(ownPhone)
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1)) as ProfileField
      if (!PROFILE_FIELDS.includes(id)) return
      const el = ref.current?.querySelector<HTMLInputElement>(`#${id}`)
      if (!el) return
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
      el.focus({ preventScroll: true })
      el.classList.remove('animate-pop')
      void el.offsetWidth
      el.classList.add('animate-pop')
    }
    go()
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])
  // 비어 있으면 노란 테두리 (쓰는 대로 사라짐 · 다시 지우면 다시)
  const missing = (key: ProfileField, value: string) => (need.includes(key) && !value.trim() ? '' : undefined)
  const onInput = (e: React.FormEvent<HTMLFormElement>) => {
    const el = e.target as HTMLInputElement
    if (el.name === 'bank_account') setAcct(el.value)
    if (el.name === 'bank_name') setBank(el.value) // ✏️ 정기 개선 2026-12-04 22:36
    if (el.name === 'emergency_phone') setEmer(el.value) // ✏️ 정기 개선 2026-12-10 09:35: 내 번호와 같은지 보려고
    if (!PROFILE_FIELDS.includes(el.name as ProfileField) || !need.includes(el.name as ProfileField)) return
    if (el.value.trim()) el.removeAttribute('data-missing')
    else el.setAttribute('data-missing', '')
  }
  return (
    <form id="profile-form" ref={ref} action={action} onReset={keepInputs} onInput={onInput} className="card space-y-3">
      {/* 계좌·주소를 고친 뒤 '저장'을 잊고 나가지 않게: 아래 탭 위에 저장 바 */}
      <UnsavedBar formId="profile-form" state={state} />
      <h2 className="font-bold" data-account-title>
        {payWord} 계좌 · 연락 정보
      </h2>
      {/* 계좌를 요청한 회사가 있으면: 누가 기다리는지 한 줄 → 계좌번호를 다 쓰면 '저장하면 알려요'로 바뀌며 톡 (움직임 줄이기면 안 움직임) */}
      {waiting && !initial.bank_account && (
        <p
          key={acctReady ? 'ready' : 'wait'}
          className={`flex animate-pop items-center gap-1.5 rounded-xl px-3 py-2 text-sm ${acctReady ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}
          data-account-waiting={acctReady ? 'ready' : 'wait'}
        >
          <Icon name={acctReady ? 'check' : 'card'} className="shrink-0" />
          <span className="min-w-0 truncate">
            {acctReady ? (
              <>
                저장하면 <b>{waiting}</b>에 바로 알려요
              </>
            ) : (
              <>
                <b>{waiting}</b>에서 계좌를 기다려요
              </>
            )}
          </span>
        </p>
      )}
      {/* ✏️ 정기 개선 2026-12-04 22:36: 이미 있던 계좌를 바꾸는 중이고 지급 전 근무가 있으면 → 저장하면 그 회사에 알린다는 한 줄 (톡 0.25초 · 움직임 줄이기면 안 움직임)
          옛 계좌로 보내는 실수를 막으려고 · 처음 등록·계좌 지우기는 해당 없음 */}
      {owed && initial.bank_account && acctReady && (acct.replace(/\D/g, '') !== initial.bank_account.replace(/\D/g, '') || bank !== initial.bank_name) && (
        <p
          className="flex animate-pop items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 [animation-duration:250ms] motion-reduce:animate-none"
          data-account-owed
        >
          <Icon name="check" className="shrink-0" />
          {/* 회사 이름이 길면 이름만 줄임 (건수는 늘 보이게) */}
          <span className="shrink-0">저장하면</span>
          <b className="min-w-0 truncate">{owed.to}</b>
          <span className="-ml-1.5 shrink-0 whitespace-nowrap">에 알려요 · 지급 전 {owed.n}건</span>
        </p>
      )}
      <div className="grid grid-cols-[1fr_1.2fr] gap-3">
        <div className="min-w-0">
          <label className="label" htmlFor="bank_name">
            은행
          </label>
          <select id="bank_name" name="bank_name" className="input" defaultValue={initial.bank_name} data-placeholder /* ✏️ 정기 개선 2026-12-12 01:35: 고르기 전엔 흐린 글자 (globals.css) · 예전: 없음 */>
            <option value="">은행 선택</option>
            {BANKS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="bank_account">
            계좌번호
          </label>
          <input
            id="bank_account"
            name="bank_account"
            className="input scroll-mt-24"
            inputMode="numeric"
            placeholder="숫자만"
            defaultValue={initial.bank_account}
            onPaste={onAccountPaste}
            data-missing={missing('bank_account', initial.bank_account)}
          />
        </div>
      </div>
      {/* 계좌번호: 쓰는 대로 몇 자리인지 (10~16자리면 ✓) */}
      <div className="-mt-2">
        <AccountDigits value={acct} fallback="계좌번호는 숫자 10~16자리 · 본인 명의 계좌가 가장 빨라요" />
        {/* ✏️ 정기 개선 2026-12-12 01:35: 계좌번호와 은행 칸이 엇갈려 보이면 '○○ 계좌 같아요 · ○○로 바꾸기' (막지는 않음) · 예전: 자리 수 줄만 */}
        <BankGuess />
      </div>
      {/* 예금주·비상연락처는 두 칸으로 (위아래로 덜 길게) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <label className="label" htmlFor="account_holder">
            예금주
          </label>
          <input id="account_holder" name="account_holder" className="input" placeholder="비우면 본인 이름" defaultValue={initial.account_holder} />
        </div>
        <div className="min-w-0">
          <label className="label whitespace-nowrap" htmlFor="emergency_phone">
            비상연락처 <span className="font-normal text-mute">(선택)</span>
          </label>
          <input
            id="emergency_phone"
            name="emergency_phone"
            className="input"
            inputMode="tel"
            placeholder="가족 번호"
            onInput={onPhoneInput}
            title="현장에서 연락이 안 될 때 담당자가 걸어요"
            defaultValue={phoneShown(initial.emergency_phone)}
            data-missing={missing('emergency_phone', initial.emergency_phone)}
          />
        </div>
      </div>
      {ownName && <HolderHint ownName={ownName} />}
      {/* ✏️ 정기 개선 2026-12-10 09:35: 비상연락처 = 내 번호면 노란 한 줄 (톡 0.25초 · 움직임 줄이기면 안 움직임 · 저장은 막지 않음) · 예전: 없음 */}
      {emerSelf && (
        <p
          className="flex animate-pop items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 [animation-duration:250ms] motion-reduce:animate-none"
          role="status"
          data-emergency-self
        >
          <Icon name="phone" className="mt-px shrink-0" />
          <span className="min-w-0">
            비상연락처가 <b>내 번호</b>와 같아요 · 나와 연락이 안 될 때 담당자가 거는 번호라 <b>가족이나 지인 번호</b>를 적어 주세요
          </span>
        </p>
      )}
      <div>
        <label className="label" htmlFor="address">
          주소
        </label>
        <input id="address" name="address" className="input" placeholder="예) 진주시 남강로 123" defaultValue={initial.address} data-missing={missing('address', initial.address)} />
        {/* ✏️ 정기 개선 2026-12-30 13:35 — 새로 추가: 주소에 동·번지(숫자)가 없으면 바로 아래 한 줄 (막지는 않음, 저장 그대로) · 예전: 주소 칸만 */}
        <AddrHint name="address" kind="worker" className="mt-1.5" />
      </div>
      <FormMessage state={state} />
      <SubmitButton>저장</SubmitButton>
    </form>
  )
}

export function PinForm() {
  const [state, action] = useActionState(changePin, null)
  return (
    // ✏️ 정기 개선 2027-01-02 21:35: 바꾸고 나면 접힌 줄이 '✓ 방금 바꿨어요' (초록 · 0.25초 톡) — 예전: summary="숫자 6자리 비밀번호 바꾸기" 만
    <Fold
      title="비밀번호 변경"
      summary={
        state?.ok ? (
          <span data-pin-changed className="inline-block animate-pop font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none">
            ✓ 방금 바꿨어요
          </span>
        ) : (
          '숫자 6자리 비밀번호 바꾸기'
        )
      }
    >
      <form action={action} onReset={keepInputs} className="space-y-3">
        {/* ✏️ 정기 개선 2027-01-02 21:35: 칸 세 개를 PinChangeFields로 (이름·자리표시 글·required·6자리는 그대로)
            + 누르기 전 미리 확인(현재 6자리 안 됨·새 6자리 안 됨·확인 다름은 보내지 않음) · 쉬운 번호/같은 번호 한 줄 · 확인 ✓/흔들림 · 틀린 현재 비밀번호만 비우고 커서 · 바꾸면 세 칸 비움 · 👁 보기
            예전:
            <input name="current" type="password" inputMode="numeric" maxLength={6} className="input" placeholder="현재 비밀번호" required />
            <div className="grid grid-cols-2 gap-3">
              <input name="pin" type="password" inputMode="numeric" maxLength={6} className="input" placeholder="새 비밀번호 6자리" required />
              <input name="pin2" type="password" inputMode="numeric" maxLength={6} className="input" placeholder="새 비밀번호 확인" required />
            </div> */}
        <PinChangeFields state={state} />
        <FormMessage state={state} />
        <SubmitButton className="btn-soft">변경</SubmitButton>
      </form>
    </Fold>
  )
}

// ✏️ 정기 개선 2027-01-02 22:35 — left(남은 확정 근무·지원) 받아 탈퇴 칸 안쪽을 WithdrawFields로 (예전: export function WithdrawForm() { … })
export function WithdrawForm({ left = null }: { left?: WithdrawLeft | null } = {}) {
  const [state, action] = useActionState(withdraw, null)
  const approved = left?.next ? left.approved : 0
  return (
    <Fold
      title="회원 탈퇴"
      summary="계정 삭제 · 근무 기록은 법에 따라 3년 보관"
      // ✏️ 정기 개선 2027-01-02 22:35 — 확정 근무가 남아 있으면 접힌 채로도 보이게 (예전: badge 없음)
      badge={approved > 0 ? <span className="animate-pop rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-withdraw-badge>확정 근무 {approved}건</span> : undefined}
    >
      <form action={action} onReset={keepInputs} className="space-y-3">
        <p className="text-sm text-sub">
          근무 기록이 없으면 정보가 바로 지워져요. 근무 기록이 있으면 근로기준법에 따라 근로계약서·임금 기록을 3년 동안 보관한 뒤 지우고,
          계정은 바로 쓸 수 없게 돼요.
        </p>
        {/* ✏️ 정기 개선 2027-01-02 22:35 — 비밀번호 칸·버튼을 WithdrawFields로 (남은 근무 안내 · 6자리 전 막기 · 틀리면 비우기 · 확정 근무 있으면 두 번 누르기)
            예전: <input name="pin" type="password" inputMode="numeric" maxLength={6} className="input" placeholder="비밀번호 확인" required />
                  <FormMessage state={state} />
                  <SubmitButton className="btn-danger">탈퇴하기</SubmitButton> */}
        <WithdrawFields state={state} left={left} />
        <FormMessage state={state} />
      </form>
    </Fold>
  )
}
