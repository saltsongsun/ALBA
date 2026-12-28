'use client'

// ✏️ 정기 개선 2026-12-13 07:35: 새 부품 — '회사로 시작하기'에서 이미 맡고 있는 회사를 또 만들려 할 때 그 회사 관리자 화면으로 바로 가기
// 가입 칸(form) 안에 있어도 가입을 보내지 않게, 따로 둔 빈 폼(OWN_SWITCH_FORM)으로 보냄 → 서버의 '회사 바꾸기'(switchCompany)가 내가 들어갈 수 있는 회사인지 다시 확인
import { switchCompany } from '@/app/actions/company'
import { companyParts } from './CompanyMark'
// ✏️ 정기 개선 2026-12-28 07:35: 아래 '지금 맡은 회사' 칩(OwnCompanyChip)에 씀 (새로 추가)
import { useFormStatus } from 'react-dom'
import { CompanyLabel } from './CompanyMark'

export const OWN_SWITCH_FORM = 'own-company-switch'

/** 가입 칸 바깥에 한 번만 두는 빈 폼 (버튼이 회사 id를 실어 보냄) */
export function OwnSwitchForm() {
  return <form id={OWN_SWITCH_FORM} action={switchCompany} hidden />
}

/** '이미 맡고 있는 회사예요 · 테스트  그 회사로 가기 →' 의 회사 이름 + 버튼 (누를 때 0.15초 살짝 눌림 · 움직임 줄이기면 없음) */
export default function OwnCompanySwitch({ id, name }: { id: string; name: string }) {
  return (
    <>
      <b className="text-ink" title={name}>
        {companyParts(name).core}
      </b>{' '}
      <button
        type="submit"
        form={OWN_SWITCH_FORM}
        formNoValidate
        name="company"
        value={id}
        className="tap whitespace-nowrap text-brand-600 underline underline-offset-2 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
        data-own-switch={id}
      >
        그 회사로 가기 →
      </button>
    </>
  )
}

/**
 * ✏️ 정기 개선 2026-12-28 07:35: 새 부품 — '회사로 시작하기'의 '지금 맡은 회사' 칩을 누르면 그 회사 관리자 화면으로 바로 감
 * 칩마다 따로 작은 폼 (회사 id만 실어 보냄) → 서버의 '회사 바꾸기'(switchCompany)가 내가 들어갈 수 있는 회사인지 다시 확인
 * 누르는 동안 첫 글자 동그라미 둘레가 도는 표시 + 칩이 살짝 흐려짐 (0.15초) · 누를 때 0.15초 살짝 눌림 · 움직임 줄이기면 없음
 * 예전: 칩은 이름만 보여 주는 글자 (누를 수 없음)
 */
export function OwnCompanyChip({ id, name }: { id: string; name: string }) {
  return (
    <form action={switchCompany} className="min-w-0" data-own-chip-form={id}>
      <input type="hidden" name="company" value={id} />
      <OwnChipButton name={name} />
    </form>
  )
}

/** 칩 버튼 (useFormStatus는 폼 안의 부품에서만 읽혀서 따로 둠) */
function OwnChipButton({ name }: { name: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${name} 관리자 화면으로 가기`}
      title={`${name} 관리자 화면으로 가기`}
      className="inline-flex min-w-0 max-w-[11rem] items-center gap-0.5 rounded-full border border-line bg-white py-1 pr-2 pl-1 font-semibold transition duration-150 hover:border-brand-200 active:scale-[0.97] disabled:opacity-70 motion-reduce:transition-none"
      data-start-own-chip
      data-own-chip-pending={pending || undefined}
    >
      <span className="relative flex min-w-0 items-center">
        <CompanyLabel name={name} markClass="size-5 rounded-full text-[10px]" />
        {pending && (
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-0 size-[26px] -translate-x-[3px] -translate-y-1/2 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" data-own-chip-spin />
        )}
      </span>
      <span aria-hidden className="shrink-0 text-mute">
        ›
      </span>
    </button>
  )
}
