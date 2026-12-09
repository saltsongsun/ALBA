import { mapLinks, type Place } from '@/lib/map'
import { CopyButton } from './ui'

/** 행사장 지도 + 카카오맵·길찾기·네이버 지도 버튼 (장소 이름·주소·좌표가 모두 없으면 그리지 않음) */
export default function VenueMap(place: Place) {
  const links = mapLinks(place)
  if (!links) return null
  const copy = place.address || place.name
  // 버튼 수에 맞춰 같은 너비 칸으로: 4개면 2×2, 3개면 한 줄 3칸 (360px에서 마지막 버튼 하나만 아랫줄로 떨어지지 않게)
  const n = (links.route ? 1 : 0) + 2 + (copy ? 1 : 0)
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      {/* ✏️ 정기 개선 2026-12-10 03:35: 지도가 뜨기 전(느린 휴대폰 데이터·지도 막힘)에도 빈 회색 칸 대신 📍 장소 이름·주소가 먼저 보이게 — 지도가 뜨면 그 위를 덮음
          예전: <iframe className="block h-40 w-full bg-bg sm:h-52" /> 하나 (뜨기 전엔 빈 회색 칸) · 지도 주소·버튼은 그대로 */}
      <div className="relative h-40 bg-bg sm:h-52">
        <div data-map-placeholder aria-hidden className="absolute inset-0 grid place-items-center overflow-hidden px-4 text-center">
          <div
            data-map-pulse
            className="absolute inset-0 animate-[skeleton-pulse_1.4s_ease-in-out_infinite] opacity-60 motion-reduce:animate-none"
            style={{
              // 길 모양 격자 (지도 자리라는 게 보이게)
              backgroundImage:
                'linear-gradient(transparent 46%, var(--color-line) 46%, var(--color-line) 54%, transparent 54%), linear-gradient(90deg, transparent 46%, var(--color-line) 46%, var(--color-line) 54%, transparent 54%)',
              backgroundSize: '72px 72px',
            }}
          />
          <div className="relative grid max-w-full justify-items-center gap-0.5">
            <span className="text-2xl leading-none">📍</span>
            {place.name && <span className="max-w-full truncate text-sm font-bold">{place.name}</span>}
            {place.address && place.address !== place.name && <span className="line-clamp-2 text-xs break-keep text-sub">{place.address}</span>}
            <span className="text-[11px] text-mute">지도를 불러오는 중…</span>
          </div>
        </div>
        <iframe
          title={`${place.name || place.address || '행사장'} 지도`}
          src={links.embed}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="absolute inset-0 block h-full w-full"
        />
      </div>
      <div className={`grid gap-1.5 p-2.5 ${n === 3 ? 'grid-cols-3' : 'grid-cols-2'}`} data-map-buttons={n}>
        {links.route && (
          <a href={links.route} target="_blank" rel="noreferrer" className="btn-primary btn-sm w-full">
            길찾기
          </a>
        )}
        <a href={links.kakao} target="_blank" rel="noreferrer" className="btn-soft btn-sm w-full">
          카카오맵
        </a>
        <a href={links.naver} target="_blank" rel="noreferrer" className="btn-gray btn-sm w-full">
          네이버 지도
        </a>
        {/* 택시·내비 앱에 붙여 넣기 좋게 주소만 (주소가 없으면 장소 이름) */}
        {copy && <CopyButton text={copy} label={place.address ? '주소 복사' : '장소 복사'} className="btn-gray btn-sm w-full" />}
      </div>
    </div>
  )
}
