'use client'

// ✏️ 정기 개선 2026-12-13 07:35: 새 부품 — '회사로 시작하기'에서 이미 맡고 있는 회사를 또 만들려 할 때 그 회사 관리자 화면으로 바로 가기
// 가입 칸(form) 안에 있어도 가입을 보내지 않게, 따로 둔 빈 폼(OWN_SWITCH_FORM)으로 보냄 → 서버의 '회사 바꾸기'(switchCompany)가 내가 들어갈 수 있는 회사인지 다시 확인
import { switchCompany } from '@/app/actions/company'
import { companyParts } from './CompanyMark'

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
