import Link from 'next/link'
import { fmtDate } from '@/lib/time'
import { daysUntil } from '@/lib/worker-payday'

/**
 * 근무 카드의 정산일 한 줄 (내 근무 홈 '근무 내역 · 급여' · '지난 근무'가 같은 모양)
 * - 아직: 주황 '💰 정산 예정 11/25(화)' + 남은 날 'D-5' (그날이면 '오늘')
 * - 지났는데 입금 전: 빨강 '💰 정산일 11/17(화) 지남 · 문의 →' (그 회사 담당자에게 준비된 글로)
 * - 그 뒤 물어봤으면: '… 지남 · ✓ 물어봄 ›' (답 보러 그 회사 문의함)
 * 제목 위를 덮은 공고 링크보다 위에 놓여야 눌림 (relative z-10)
 */
// ✏️ 정기 개선 2026-12-27 17:35: typical 추가 — 정산일 안내가 아직 없으면(label 없음) 빈칸 대신 '💰 이 회사는 보통 근무 3일 뒤 입금해요' 흐린 한 줄
//   (그 회사 지급 기록 중간값 · 약속이 아니라 지난 기록이라는 걸 흐린 글씨로) · 없으면 예전처럼 아무것도 안 보임
//   (예전: { jobId, companyId, label, due, asked, today } · if (!label) return null)
export default function PaydayLine({ jobId, companyId, label, due, asked, today, typical }: { jobId: string; companyId: string | null; label: string | null; due: string | null; asked: boolean; today: string; typical?: number | null }) {
  if (!label) {
    if (typical == null) return null
    return (
      <p className="animate-pop text-xs text-mute [animation-duration:250ms] motion-reduce:animate-none" data-payday-typical={typical} title="이 회사의 최근 지급 기록 기준이에요. 정확한 날은 담당자가 알려 줘요.">
        💰 이 회사는 보통 <b className="font-semibold text-sub">{typical <= 0 ? '근무한 날' : `근무 ${typical}일 뒤`}</b> 입금해요
      </p>
    )
  }
  if (due && due < today) {
    return asked ? (
      <Link href={`/me/chat?co=${companyId ?? ''}`} className="relative z-10 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-sub transition active:scale-95" data-payday-line="asked">
        <span className="text-rose-600">💰 정산일 {fmtDate(due)} 지남</span> · ✓ 물어봄 ›
      </Link>
    ) : (
      <Link href={`/me/chat?job=${jobId}&ask=paylate`} className="relative z-10 inline-flex items-center gap-1 rounded-md text-xs font-bold text-rose-600 transition active:scale-95" data-payday-line="over">
        💰 정산일 {fmtDate(due)} 지남 · 문의 →
      </Link>
    )
  }
  const left = due ? daysUntil(due, today) : null
  return (
    <p className="text-xs font-semibold text-amber-700" data-payday-line>
      💰 정산 예정 {label}
      {left !== null && (
        <span className={`ml-1.5 inline-block rounded px-1 align-[1px] text-[11px] font-bold tabular-nums ${left === 0 ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-800'}`} data-payday-left={left}>
          {left === 0 ? '오늘' : `D-${left}`}
        </span>
      )}
    </p>
  )
}
