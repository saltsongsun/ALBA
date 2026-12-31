// ✏️ 정기 개선 2026-12-31 17:35 새 파일
// '기간·시간·휴게·임금·지급일·장소·업무'처럼 가운데 점으로 이은 짧은 이름 목록.
// 한 줄에 다 안 들어가면 이름 사이에서만 줄을 바꾸고, '·'는 앞 이름에 붙여서 다음 줄 맨 앞에 '·업무'처럼 혼자 가지 않게 함.
// 글자는 items.join('·')와 똑같음 (<wbr>는 글자가 아니라 줄 바꿀 수 있는 자리만 알려 줌) · 서버·브라우저 어디서나 그려짐
import { Fragment } from 'react'

export default function DotWrap({ items }: { items: readonly string[] }) {
  return (
    <>
      {items.map((m, i) => (
        // 줄 바꿀 자리(<wbr>)는 묶음 밖에 둠 — 묶음(nowrap) 안에 두면 그 자리도 막힘
        <Fragment key={`${i}-${m}`}>
          <span className="whitespace-nowrap">{i < items.length - 1 ? `${m}·` : m}</span>
          {i < items.length - 1 && <wbr />}
        </Fragment>
      ))}
    </>
  )
}
