import { bankMismatch } from '@/lib/bankPaste'

/**
 * ✏️ 정기 개선 2026-12-12 01:35: 관리자 화면 계좌 옆 작은 칩 (새로 만든 칸 · 예전: 없음)
 * 계좌번호 모양(예: 앞자리 3333 · 13자리 = 카카오뱅크)과 고른 은행이 다르면 '⚠ 은행 확인 · 카카오뱅크?'
 * 잘못된 은행으로 보내면 입금이 되돌아와 급여가 늦어짐 → 보내기 전에 근무자에게 되묻게. 막지는 않음 · 번호는 안 보여 줌
 * 처음 보일 때 톡 0.25초 (움직임 줄이기면 안 움직임)
 */
export default function BankCheck({ account, bank, className = 'ml-1.5 inline-block' }: { account: string | null | undefined; bank: string | null | undefined; className?: string }) {
  const g = bankMismatch(account, bank)
  if (!g) return null
  return (
    <span
      data-bank-check={g.bank}
      title={`계좌번호 모양이 ${g.bank} 같아요. 보내기 전에 은행을 확인해 주세요`}
      className={`${className} animate-pop rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-amber-800 [animation-duration:250ms] motion-reduce:animate-none`}
    >
      ⚠ 은행 확인 <span className="font-semibold">· {g.bank}?</span>
    </span>
  )
}
