'use client'

// ✏️ 새 파일 (사용자 요청 2026-12-13 "아파서 앱에서 조작이 어렵거나 / 다쳐서 집에 귀가 했거나 할때 메뉴가 없어"):
// 근무 중인 근무자가 아프거나 다쳐서 먼저 집에 갈 때 — '근무 종료' 버튼 아래 작게 접힌 칸.
// 아파요/다쳤어요를 고르고 누르면 지금 시각으로 근무가 끝나고 담당자에게 알림 (위치 확인 없음 · 일한 시간 급여는 그대로)
// 다쳤어요를 고르면 산재 안내 + 119 (0.25초 톡 · 움직임 줄이기면 없음)

import { useState, useTransition } from 'react'
import { leaveSick, type ClockResult } from '@/app/actions/worker'
import { skipSickToday } from '@/app/actions/worker' // ✏️ 사용자 요청 2026-12-13 (2): 아파서·다쳐서 오늘 못 감
import { INJURY_HELP, SICK_REASONS, type SickReason } from '@/lib/signals'
import { sickChoice } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 고르는 칸 이름
import { sickWord } from '@/lib/signals' // ✏️ 정기 개선 2026-12-13 21:35: '이미 알렸어요' 줄 — 새로 추가
import { FormMessage, haptic } from './ui'

export default function SickLeave({ attId }: { attId: string }) {
  const [why, setWhy] = useState<SickReason | null>(null)
  const [memo, setMemo] = useState('')
  const [res, setRes] = useState<ClockResult | null>(null)
  const [pending, start] = useTransition()
  const go = () => {
    if (!why) return
    start(async () => {
      try {
        setRes(await leaveSick(attId, why, memo))
      } catch {
        setRes({ error: '인터넷 연결이 약해요. 신호가 잡히는 곳에서 다시 누르거나 담당자에게 전화해 주세요.' })
      }
    })
  }
  return (
    <details className="group/sick" data-sick-leave>
      <summary className="tap mx-auto flex w-fit cursor-pointer items-center gap-1 py-1 text-sm font-semibold text-sub before:hidden">
        {/* ✏️ 사용자 요청 2026-12-13 (3): 개인 사정도 고를 수 있어 제목을 넓힘 — 예전: 🤒 아파서·다쳐서 먼저 가야 하나요? */}
        🤒 아프거나 사정이 있어 먼저 가야 하나요?
        <span aria-hidden className="text-mute transition-transform duration-200 group-open/sick:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <div className="mt-2 space-y-2.5 rounded-xl bg-bg p-3">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="먼저 가는 까닭">
          {SICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={why === r}
              data-sick-reason={r}
              onClick={() => {
                setWhy(r)
                setRes(null)
                haptic()
              }}
              // ✏️ 사용자 요청 2026-12-13 (3): 세 번째 '개인 사정'은 두 칸 너비 (360px에서 한 줄) — 예전: 두 칸만
              className={`rounded-xl px-3 py-2.5 text-[15px] font-bold ring-1 transition duration-150 active:scale-[0.97] motion-reduce:transition-none ${r === '개인 사정으로' ? 'col-span-2' : ''} ${
                why === r ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-sub ring-line'
              }`}
            >
              {sickChoice(r) /* ✏️ (3) — 예전: {r === '다쳐서' ? '🩹 다쳤어요' : '🤒 아파요'} */}
            </button>
          ))}
        </div>
        {why === '다쳐서' && (
          <p className="animate-pop rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-sick-injury>
            🩹 {INJURY_HELP}
            <span className="mt-0.5 block font-semibold">
              많이 다쳤으면 바로{' '}
              <a href="tel:119" className="underline underline-offset-2">
                119
              </a>
              에 전화하세요.
            </span>
          </p>
        )}
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={100}
          className="input py-2 text-sm"
          placeholder="상황 (선택) 예: 열이 나요 · 집에 급한 일" // ✏️ (3) — 예전: 예: 열이 나요 · 손을 베였어요
          aria-label="상황 (선택)"
        />
        <button type="button" onClick={go} disabled={!why || pending} className="btn-primary w-full disabled:opacity-60" data-sick-go>
          {/* ✏️ (3): 고르기 전 말 — 예전: '아파요 · 다쳤어요 중에 골라 주세요' */}
          {pending ? '처리 중…' : why ? '지금 근무 끝내고 담당자에게 알리기' : '까닭을 골라 주세요'}
        </button>
        <p className="hint">지금 시각으로 근무가 끝나고, 그때까지 일한 시간 급여는 지급돼요. 누르기 힘들면 담당자에게 전화해 주세요. 담당자가 대신 기록할 수 있어요.</p>
        <FormMessage state={res} />
      </div>
    </details>
  )
}

/**
 * ✏️ 사용자 요청 2026-12-13 "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도 대응이 필요해" (새로 추가 · 예전: 없음):
 * 출근 전에 아프거나 다쳐서 오늘 못 갈 때 — 내 근무 '오늘의 근무' 카드 아래 작게 접힌 칸.
 * 아파요/다쳤어요 → (남은 날이 있으면) '남은 날도 못 가요' → 누르면 오늘을 근무일에서 빼고 담당자에게 알림.
 * 남는 날이 없으면 '이 근무가 취소돼요'를 먼저 보여 줌 · 다쳤어요를 고르면 산재 안내 (0.25초 톡 · 움직임 줄이기면 없음)
 */
// ✏️ 정기 개선 2026-12-13 21:35: hint 추가 — 오늘 다른 근무를 이미 아파서·다쳐서·사정으로 알렸으면 칸을 펼치고 같은 까닭을 골라 둠 + 어디에 알렸는지 한 줄
//   (보내기는 근무자가 버튼을 눌러야 · 까닭은 바꿀 수 있음) · 예전: ({ appId, ahead, worked, today }) · 늘 접힘 · 까닭 안 고름
export function SickDay({
  appId,
  ahead,
  worked,
  today,
  hint,
}: {
  appId: string
  ahead: string[]
  worked: boolean
  today: string
  hint?: { reason: SickReason; left: boolean; byAdmin: boolean; where: string }
}) {
  const [why, setWhy] = useState<SickReason | null>(hint?.reason ?? null) // ✏️ 정기 개선 2026-12-13 21:35 — 예전: useState<SickReason | null>(null)
  const [rest, setRest] = useState(false)
  const [memo, setMemo] = useState('')
  const [res, setRes] = useState<ClockResult | null>(null)
  const [pending, start] = useTransition()
  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
  // 누르면 어떻게 되는지: 남는 날이 없고 일한 날도 없으면 확정 취소 (서버 sickDayPlan과 같은 규칙)
  const leftAfter = rest ? [] : ahead
  const cancels = !leftAfter.length && !worked
  const go = () => {
    if (!why) return
    start(async () => {
      try {
        setRes(await skipSickToday(appId, why, memo, rest))
      } catch {
        setRes({ error: '인터넷 연결이 약해요. 신호가 잡히는 곳에서 다시 누르거나 담당자에게 전화해 주세요.' })
      }
    })
  }
  return (
    // ✏️ 정기 개선 2026-12-13 21:35: hint가 있으면 처음부터 펼침 (data-sick-day-hint) — 예전: <details className="group/sickday" data-sick-day>
    <details className="group/sickday" data-sick-day open={hint ? true : undefined} data-sick-day-hint={hint ? hint.reason : undefined}>
      <summary className="tap mx-auto flex w-fit cursor-pointer items-center gap-1 py-1 text-sm font-semibold text-sub before:hidden">
        {/* ✏️ 사용자 요청 2026-12-13 (3): 개인 사정도 — 예전: 🤒 아파서·다쳐서 오늘 못 가요 */}
        🤒 아프거나 사정이 있어 오늘 못 가요
        <span aria-hidden className="text-mute transition-transform duration-200 group-open/sickday:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <div className="mt-2 space-y-2.5 rounded-xl bg-bg p-3">
        {/* ✏️ 정기 개선 2026-12-13 21:35 — 새로 추가: 어디에 이미 알렸는지 (다른 회사면 짧은 이름 · 같은 회사면 '다른 근무') · 0.25초 올라옴, 움직임 줄이기면 없음 */}
        {hint && (
          <p className="animate-rise rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900 [animation-duration:250ms] motion-reduce:animate-none" data-sick-day-note>
            <span className="font-semibold">
              {hint.where ? <span data-sick-day-where>{hint.where}</span> : '다른 근무'}
              {/* 먼저 귀가 / 내가 '오늘 못 가요' / 담당자가 대신 기록 */}
              {hint.left
                ? `에서 ${sickWord(hint.reason)} 먼저 귀가했어요`
                : hint.byAdmin
                  ? `${hint.where ? ' 담당자가' : '는 담당자가'} ${sickWord(hint.reason)} 쉬는 날로 기록했어요`
                  : `에 ${sickWord(hint.reason)} 못 간다고 알렸어요`}
            </span>
            <span className="block text-sky-800">이 근무도 못 가면 아래 버튼을 눌러 주세요. 까닭은 같게 골라 뒀어요.</span>
          </p>
        )}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="못 가는 까닭">
          {SICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={why === r}
              data-sick-day-reason={r}
              onClick={() => {
                setWhy(r)
                setRes(null)
                haptic()
              }}
              // ✏️ 사용자 요청 2026-12-13 (3): 세 번째 '개인 사정'은 두 칸 너비 (360px에서 한 줄) — 예전: 두 칸만
              className={`rounded-xl px-3 py-2.5 text-[15px] font-bold ring-1 transition duration-150 active:scale-[0.97] motion-reduce:transition-none ${r === '개인 사정으로' ? 'col-span-2' : ''} ${
                why === r ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-sub ring-line'
              }`}
            >
              {sickChoice(r) /* ✏️ (3) — 예전: {r === '다쳐서' ? '🩹 다쳤어요' : '🤒 아파요'} */}
            </button>
          ))}
        </div>
        {why === '다쳐서' && (
          <p className="animate-pop rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-sick-day-injury>
            🩹 {INJURY_HELP}
          </p>
        )}
        {ahead.length > 0 && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line" data-sick-day-rest>
            <input type="checkbox" checked={rest} onChange={(e) => setRest(e.target.checked)} className="size-4 accent-sky-600" />
            <span className="min-w-0">
              남은 날도 못 가요 <span className="text-mute">({ahead.length > 2 ? `${md(ahead[0])} 외 ${ahead.length - 1}일` : ahead.map(md).join(', ')})</span>
            </span>
          </label>
        )}
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={100}
          className="input py-2 text-sm"
          placeholder="상황 (선택) 예: 열이 나요 · 가족 일" // ✏️ (3) — 예전: 예: 열이 나요 · 발목을 삐었어요
          aria-label="상황 (선택)"
        />
        {/* 누르면 바뀌는 것 한 줄 (고를 때마다 톡 0.2초 · 움직임 줄이기면 없음) */}
        <p
          key={`${rest}-${cancels}`}
          className={`animate-pop rounded-lg px-3 py-2 text-xs [animation-duration:200ms] motion-reduce:animate-none ${cancels ? 'bg-rose-50 text-rose-700' : 'bg-white text-sub ring-1 ring-line'}`}
          data-sick-day-result={cancels ? 'cancel' : 'skip'}
        >
          {cancels
            ? '남는 근무일이 없어 이 근무가 취소돼요.'
            : `오늘(${md(today)})${rest ? '부터 남은 날까지' : ''} 근무가 빠져요. ${leftAfter.length ? `남는 근무일: ${leftAfter.length > 2 ? `${md(leftAfter[0])} 외 ${leftAfter.length - 1}일` : leftAfter.map(md).join(', ')}` : '이미 일한 날 급여는 그대로예요.'}`}
        </p>
        <button type="button" onClick={go} disabled={!why || pending} className="btn-primary w-full disabled:opacity-60" data-sick-day-go>
          {/* ✏️ (3): 고르기 전 말 — 예전: '아파요 · 다쳤어요 중에 골라 주세요' */}
          {pending ? '처리 중…' : why ? '오늘 근무 빼고 담당자에게 알리기' : '까닭을 골라 주세요'}
        </button>
        {/* ✏️ (3): 개인 사정도 같은 규칙 — 예전: '아파서 빠진 날은 결근으로 남지 않아요.' */}
        <p className="hint">담당자에게 바로 알림이 가요. 이렇게 빠진 날은 결근으로 남지 않아요. 누르기 힘들면 담당자에게 전화해 주세요.</p>
        <FormMessage state={res} />
      </div>
    </details>
  )
}
