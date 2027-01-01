// ✏️ 정기 개선 2026-12-13 10:35: 새 부품 — 회사 설정 위 '내 회사 n곳 한눈에' (여러 회사를 맡은 대표·관리자만)
// 회사마다 계약서에 들어가는 정보 4가지(사업자등록번호·회사 주소·직인·문의 연락처)를 채웠는지 · 기본 시급 · 5인 이상 체크를 한 카드에
// → 덜 채운 회사를 바로 알아보고 '설정 보기'로 그 회사 설정 화면으로 (서버의 회사 바꾸기가 내가 들어갈 수 있는 회사인지 다시 확인)
// 화면으로 보내는 건 채웠는지(예/아니오)·시급 숫자·5인 이상 여부뿐 — 번호·주소·연락처 글자와 직인 그림은 보내지 않음
// 움직임: 펼치면 줄이 0.25초씩 차례로 올라옴 · 채운 칸 막대가 0.25초 자람 · › 0.2초 돌아감 (움직임 줄이기면 모두 없음)
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { CompanyLabel, companyParts } from '@/components/CompanyMark'
import { MIN_WAGE_2026 } from '@/lib/pay'
import { MIN_WAGE_2027 } from '@/lib/wage2027' // ✏️ 정기 개선 2026-12-30 06:35: 2027년 최저임금 칩 (새 파일)
import { WAGE_2027_FROM } from '@/lib/wage2027' // ✏️ 정기 개선 2027-01-02 02:35: 새로 더함 — 2027년엔 칩 글자를 올해 기준으로
import MyCompanySwitch from './MyCompanySwitch'
import MyCoFix, { MyCoLand, type FixKey } from './MyCoFix' // ✏️ 정기 개선 2026-12-30 17:35: 주황 칩을 누르면 그 회사 설정의 그 칸으로 (새 파일)
import MyCoBack from './MyCoBack' // ✏️ 정기 개선 2026-12-30 18:35: 다른 회사 설정으로 넘어온 뒤 '‹ 돌아가기' 줄 (새 파일)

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

// ✏️ 정기 개선 2027-01-02 02:35: today 더함 (없으면 예전 그대로) — 예전: export default function MyCompanies({ list }: { list: CoState[] }) {
export default function MyCompanies({ list, today }: { list: CoState[]; today?: string }) {
  const is27 = !!today && today >= WAGE_2027_FROM // ✏️ 정기 개선 2027-01-02 02:35: 새로 추가
  const needCos = list.filter((c) => needOf(c) > 0).length
  const cur = list.find((c) => c.current)
  return (
    // ✏️ 정기 개선 2026-12-30 18:35: 바깥을 묶음(<>)으로 — 위에 '‘○○’에서 넘어왔어요 · ‹ 돌아가기' 줄 (넘어온 뒤에만 · 없으면 아무것도 안 그림)
    <>
    <MyCoBack current={cur?.id} list={list.map((c) => ({ id: c.id, name: c.name, short: companyParts(c.name).core.trim() }))} form={MY_COS_FORM} />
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
      {/* ✏️ 정기 개선 2026-12-30 17:35 — 새로 추가: 다른 회사 칩을 눌러 바꿔 왔으면 바뀐 화면에서 그 칸으로 (화면에 그리는 것 없음) */}
      <MyCoLand current={cur?.id} />
      <ul className="divide-y divide-line border-t border-line">
        {list.map((c, i) => {
          const filled = filledOf(c)
          const need = needOf(c)
          const low = c.wage != null && c.wage < MIN_WAGE_2026
          // ✏️ 정기 개선 2026-12-30 17:35: 칩을 누르면 갈 칸 이름도 같이 (예전: 글자만 — [label] 배열)
          const missing = (
            [
              c.biz === 'none' && ['사업자번호', 'business_no'],
              !c.address && ['주소', 'company_address'],
              !c.seal && ['직인', 'seal'],
              !c.contact && ['문의 연락처', 'contact_phone'],
            ].filter(Boolean) as [string, FixKey][]
          )
          // ✏️ 정기 개선 2026-12-30 17:35: 칩 버튼에 같이 넘기는 것 (그 회사 · 지금 회사인지 · 회사 바꾸기 폼)
          // ✏️ 정기 개선 2026-12-30 18:35: from(지금 회사 id) 추가 — 넘어간 뒤 '‹ 돌아가기' 줄에 씀 (예전: from 없음)
          const fix = { id: c.id, short: companyParts(c.name).core.trim(), current: c.current, form: MY_COS_FORM, from: cur?.id }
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
                  // ✏️ 정기 개선 2026-12-30 18:35: from(지금 회사 id) 추가 — 넘어간 뒤 '‹ 돌아가기' 줄에 씀 (예전: from 없음)
                  <MyCompanySwitch id={c.id} name={c.name} form={MY_COS_FORM} from={cur?.id} />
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
                {/* ✏️ 정기 개선 2026-12-30 17:35: 주황 칩 → 누르면 그 칸으로 가는 버튼 (글자·색은 그대로 · 끝에 '›' · 0.15초 눌림)
                    예전: <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700" data-my-co-miss={m}>{m} 없음</span> (누를 수 없음) */}
                {missing.map(([m, key]) => (
                  <MyCoFix key={m} {...fix} field={key} label={m} className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700" data-my-co-miss={m}>
                    {m} 없음
                  </MyCoFix>
                ))}
                {c.biz === 'bad' && (
                  <MyCoFix {...fix} field="business_no" label="사업자등록번호" className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700" data-my-co-miss="번호 숫자">
                    번호 숫자 확인
                  </MyCoFix>
                )}
                {/* ✏️ 정기 개선 2026-12-30 13:35 — 새로 추가: 주소는 채웠지만 번지·건물 번호가 없으면 주황 칩 (pop 0.25초 · 움직임 줄이기면 없음)
                    '확인할 곳' 수(needOf)·막대 칸은 그대로 — 알려 주기만 */}
                {/* ✏️ 정기 개선 2026-12-30 17:35: 누르면 회사 주소 칸으로 (예전: <span> — 누를 수 없음 · 글자·색·움직임 그대로) */}
                {c.address && c.addrNoNum && (
                  <MyCoFix {...fix} field="company_address" label="회사 주소" className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-my-co-addr-nonum="">
                    주소 번지 없음
                  </MyCoFix>
                )}
                {/* ✏️ 정기 개선 2026-12-30 17:35: 최저보다 낮은 주황 칩만 누르면 기본 시급 칸으로 (회색 참고 칩은 예전 그대로 <span>) */}
                {c.wage != null && low ? (
                  <MyCoFix {...fix} field="default_hourly_wage" label="기본 시급" className="rounded-full bg-amber-50 px-1.5 py-0.5 tabular-nums text-amber-700" data-my-co-wage={String(c.wage)}>
                    시급 {c.wage.toLocaleString('ko-KR')}원 · 최저보다 낮음
                  </MyCoFix>
                ) : c.wage != null ? (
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
                {/* ✏️ 정기 개선 2026-12-30 17:35: 누르면 기본 시급 칸으로 (예전: <span> — 누를 수 없음 · 글자·색·움직임 그대로) */}
                {c.wage != null && !low && c.wage < MIN_WAGE_2027 && (
                  <MyCoFix {...fix} field="default_hourly_wage" label="기본 시급" className="rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-my-co-wage27="">
                    {/* ✏️ 정기 개선 2027-01-02 02:35: 2027년엔 '1/1부터'가 지난 말이라 '최저 10,700원보다 낮음' (예전 글자: 📅 1/1부터 {MIN_WAGE_2027.toLocaleString('ko-KR')}원보다 낮음) */}
                    {is27 ? `최저 ${MIN_WAGE_2027.toLocaleString('ko-KR')}원보다 낮음` : `📅 1/1부터 ${MIN_WAGE_2027.toLocaleString('ko-KR')}원보다 낮음`}
                  </MyCoFix>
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
    </>
  )
}
