// ✏️ 정기 개선 2026-12-13 10:35: 새 부품 — 회사 설정 위 '내 회사 n곳 한눈에' (여러 회사를 맡은 대표·관리자만)
// 회사마다 계약서에 들어가는 정보 4가지(사업자등록번호·회사 주소·직인·문의 연락처)를 채웠는지 · 기본 시급 · 5인 이상 체크를 한 카드에
// → 덜 채운 회사를 바로 알아보고 '설정 보기'로 그 회사 설정 화면으로 (서버의 회사 바꾸기가 내가 들어갈 수 있는 회사인지 다시 확인)
// 화면으로 보내는 건 채웠는지(예/아니오)·시급 숫자·5인 이상 여부뿐 — 번호·주소·연락처 글자와 직인 그림은 보내지 않음
// 움직임: 펼치면 줄이 0.25초씩 차례로 올라옴 · 채운 칸 막대가 0.25초 자람 · › 0.2초 돌아감 (움직임 줄이기면 모두 없음)
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { CompanyLabel, companyParts } from '@/components/CompanyMark'
import { MIN_WAGE_2026 } from '@/lib/pay'
import { MIN_WAGE_2027 } from '@/lib/wage2027' // ✏️ 정기 개선 2026-12-30 06:35: 2027년 최저임금 칩 (새 파일)
import MyCompanySwitch from './MyCompanySwitch'

/** '설정 보기' 버튼이 회사 id를 실어 보내는 빈 폼 */
const MY_COS_FORM = 'my-cos-switch'

export type CoState = {
  id: string
  name: string
  /** 지금 보고 있는 회사 */
  current: boolean
  /** 사업자등록번호: 숫자가 맞음 · 채웠지만 숫자가 다름 · 없음 */
  biz: 'ok' | 'bad' | 'none'
  address: boolean
  /** ✏️ 정기 개선 2026-12-30 13:35 — 새로 추가: 주소는 있는데 번지·건물 번호(숫자)가 없음 (주소 글자는 안 보냄, 예/아니오만) */
  addrNoNum?: boolean
  seal: boolean
  contact: boolean
  /** 기본 시급 (없으면 null) */
  wage: number | null
  fivePlus: boolean
}

/** 계약서 정보 4가지 중 채운 칸 수 (번호는 숫자가 달라도 채운 것으로 — 회사 설정 맨 위 목록과 같은 기준) */
const filledOf = (c: CoState) => [c.biz !== 'none', c.address, c.seal, c.contact].filter(Boolean).length
/** 확인할 것: 빈 칸 + 번호 숫자 다름 + 최저 시급보다 낮은 기본 시급 */
export const needOf = (c: CoState) => 4 - filledOf(c) + (c.biz === 'bad' ? 1 : 0) + (c.wage != null && c.wage < MIN_WAGE_2026 ? 1 : 0)

export default function MyCompanies({ list }: { list: CoState[] }) {
  const needCos = list.filter((c) => needOf(c) > 0).length
  const cur = list.find((c) => c.current)
  return (
    <details className="group card overflow-hidden p-0" data-my-cos={list.length} data-my-cos-need={needCos}>
      <summary className="tap flex min-w-0 cursor-pointer list-none items-center gap-2 px-4 py-3 before:hidden [&::-webkit-details-marker]:hidden">
        {/* 회사 첫 글자 동그라미 3개까지 겹쳐서 */}
        <span aria-hidden className="flex shrink-0 -space-x-1.5">
          {list.slice(0, 3).map((c) => (
            <CompanyMark key={c.id} name={c.name} className="size-6 rounded-full text-[11px] ring-2 ring-white" />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold">내 회사 {list.length}곳 한눈에</span>
        {needCos > 0 ? (
          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700" data-my-cos-badge="need">
            확인할 곳 {needCos}
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700" data-my-cos-badge="ok">
            ✓ 모두 채움
          </span>
        )}
        <span aria-hidden className="shrink-0 text-lg leading-none text-mute transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      {/* '설정 보기' 버튼이 회사 id를 실어 보내는 빈 폼 — 바꾼 뒤에도 회사 설정 화면에 그대로 */}
      <form id={MY_COS_FORM} action={switchCompany} hidden>
        <input type="hidden" name="back" value="/admin/settings" />
      </form>
      <ul className="divide-y divide-line border-t border-line">
        {list.map((c, i) => {
          const filled = filledOf(c)
          const need = needOf(c)
          const low = c.wage != null && c.wage < MIN_WAGE_2026
          const missing = [
            c.biz === 'none' && '사업자번호',
            !c.address && '주소',
            !c.seal && '직인',
            !c.contact && '문의 연락처',
          ].filter(Boolean) as string[]
          // 막대 4칸: 채움(다 채우면 초록) · 번호 숫자 다름(주황) · 빈 칸(회색)
          const seg = [c.biz === 'bad' ? 'bad' : c.biz === 'ok' ? 'on' : 'off', c.address ? 'on' : 'off', c.seal ? 'on' : 'off', c.contact ? 'on' : 'off']
          const allOk = need === 0
          return (
            <li
              key={c.id}
              className="flex min-w-0 animate-[rise_0.25s_var(--ease-spring)_both] flex-col gap-1.5 px-4 py-3 motion-reduce:animate-none"
              style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }}
              data-my-co={c.id}
              data-my-co-need={need}
              data-my-co-current={c.current ? '' : undefined}
            >
              <div className="flex min-w-0 items-center gap-2">
                <CompanyLabel name={c.name} markClass="size-6 rounded-full text-[11px]" className="min-w-0 flex-1 gap-1.5 text-sm font-semibold" />
                {c.current ? (
                  <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700" data-my-co-here>
                    지금 보는 중
                  </span>
                ) : (
                  <MyCompanySwitch id={c.id} name={c.name} form={MY_COS_FORM} />
                )}
              </div>
              <div className="flex min-w-0 items-center gap-2" title="사업자등록번호 · 회사 주소 · 직인 · 문의 연락처">
                <span aria-hidden className="flex h-1.5 w-16 shrink-0 origin-left animate-[grow_0.25s_ease-out_both] gap-0.5 motion-reduce:animate-none" style={{ animationDelay: `${Math.min(i, 6) * 40 + 80}ms` }}>
                  {seg.map((s, k) => (
                    <span
                      key={k}
                      className={`h-full flex-1 rounded-full ${s === 'bad' ? 'bg-amber-400' : s === 'on' ? (allOk ? 'bg-emerald-500' : 'bg-brand-500') : 'bg-line'}`}
                      data-my-co-seg={s}
                    />
                  ))}
                </span>
                <span className={`text-xs tabular-nums ${allOk ? 'font-semibold text-emerald-700' : 'text-sub'}`} data-my-co-filled={filled}>
                  {allOk ? '✓ 계약서 정보 다 채움' : `계약서 정보 ${filled}/4`}
                </span>
              </div>
              {/* 확인할 것은 주황 · 참고 정보(기본 시급 · 5인 이상)는 회색 — 360px에서 넘치면 다음 줄로 */}
              <div className="flex min-w-0 flex-wrap gap-1 text-[11px] font-semibold" data-my-co-chips>
                {missing.map((m) => (
                  <span key={m} className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700" data-my-co-miss={m}>
                    {m} 없음
                  </span>
                ))}
                {c.biz === 'bad' && (
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700" data-my-co-miss="번호 숫자">
                    번호 숫자 확인
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-30 13:35 — 새로 추가: 주소는 채웠지만 번지·건물 번호가 없으면 주황 칩 (pop 0.25초 · 움직임 줄이기면 없음)
                    '확인할 곳' 수(needOf)·막대 칸은 그대로 — 알려 주기만 */}
                {c.address && c.addrNoNum && (
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-my-co-addr-nonum>
                    주소 번지 없음
                  </span>
                )}
                {c.wage != null ? (
                  <span className={`rounded-full px-1.5 py-0.5 tabular-nums ${low ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-sub'}`} data-my-co-wage={c.wage}>
                    시급 {c.wage.toLocaleString('ko-KR')}원{low ? ' · 최저보다 낮음' : ''}
                  </span>
                ) : (
                  <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-mute" data-my-co-wage="">
                    기본 시급 없음
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-30 06:35 — 새로 추가: 기본 시급이 2026년 최저는 넘지만 2027년 최저(1/1부터 10,700원)보다 낮으면 주황 칩 하나 더 (pop 0.25초 · 움직임 줄이기면 없음)
                    '확인할 곳' 수(needOf)는 그대로 — 알려 주기만 */}
                {c.wage != null && !low && c.wage < MIN_WAGE_2027 && (
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-my-co-wage27>
                    📅 1/1부터 {MIN_WAGE_2027.toLocaleString('ko-KR')}원보다 낮음
                  </span>
                )}
                {c.fivePlus && (
                  <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-sub" data-my-co-5plus>
                    5인 이상
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="border-t border-line px-4 py-2.5 text-xs break-keep text-mute" data-my-cos-note>
        설정은 회사마다 따로예요 · 여기서 고치면 <b className="font-semibold text-sub">‘{cur ? companyParts(cur.name).core.trim() : ''}’</b>만 바뀌어요
      </p>
    </details>
  )
}
