// [장소] 장소 목록: 카테고리 탭(맛집/관광명소/숙소) + 별점 필터·정렬 + 검색 + 카드 목록 + 페이지 번호. 카드를 누르면 상세(/places/:id)로 이동.
// 장소는 서비스가 제공하는 데이터라서 등록/수정/삭제 버튼이 없습니다.
// 서버: GET /api/locations?category=&q=&min_rating=&sort=  (검색은 이름·도시·주소). 입력을 멈추고 0.3초 뒤에 검색합니다.
// 페이지는 서버가 나눕니다: 지금 페이지의 15곳과 전체 개수(total)만 받아서 페이지 번호를 만듭니다.
import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { placeApi } from '../../api/placeApi.js';
import useAsync from '../../hooks/useAsync.js';
import PlaceCard from './PlaceCard.jsx';
import { PLACE_CATEGORY, placeTabs, summaryOfPlace } from './placeUtils.js';

const SEARCH_DELAY_MS = 300;
const PAGE_SIZE = 15;    // 한 페이지에 보여 줄 카드 수 (가로 3칸 × 세로 5줄)

function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function PlaceListPage() {
  const [category, setCategory] = useState(PLACE_CATEGORY.ALL);
  const [keyword, setKeyword] = useState('');
  const searchWord = useDebounced(keyword, SEARCH_DELAY_MS);
  const [minRating, setMinRating] = useState('');   // '' 전체 / '4' / '4.5' ... 이상
  const [sort, setSort] = useState('');              // '' 기본순 / 'rating' / 'reviews'
  // 지금 보고 있는 페이지 번호. 조건(탭·검색어·별점·정렬)이 바뀌면 1페이지로 돌아갑니다.
  // (조건을 key 로 같이 저장해 두고, key 가 달라지면 1페이지로 봅니다 → 옛 페이지 번호로 한 번 더 요청하는 일이 없음)
  const filterKey = JSON.stringify([category, searchWord, minRating, sort]);
  const [pageState, setPageState] = useState({ key: filterKey, num: 1 });
  const page = pageState.key === filterKey ? pageState.num : 1;

  // 조건이나 페이지가 바뀔 때마다 그 페이지의 15곳만 요청 (늦게 온 옛 응답은 useAsync 가 버림)
  const { data, loading, error, reload } = useAsync(
    () => placeApi.listPage({ category, keyword: searchWord, page, size: PAGE_SIZE, minRating, sort }),
    [category, searchWord, minRating, sort, page],
  );
  const visiblePlaces = data?.items ?? [];
  const total = data?.total ?? 0;

  // ── 페이지 계산 ──
  // 예) 100곳 → Math.ceil(100 / 15) = 7페이지
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const pageNumbers = Array.from({ length: pageCount }, (_, i) => i + 1);

  const goPage = (num) => {
    setPageState({ key: filterKey, num });
    window.scrollTo({ top: 0, behavior: 'smooth' });   // 페이지를 바꾸면 맨 위로
  };

  return (
    <>
      <PageHeader title="장소" description="맛집, 관광명소, 숙소를 찾아보고 다녀온 사람들의 리뷰를 확인하세요." />
      <div className="list-toolbar">
        <div className="chip-row">
          {placeTabs.map((tab) => (
            <button key={tab} type="button" className={`chip${tab === category ? ' active' : ''}`} onClick={() => setCategory(tab)}>{tab}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <select className="list-search" style={{ width: 'auto' }} value={minRating} onChange={(e) => setMinRating(e.target.value)} aria-label="별점 필터">
          <option value="">별점 전체</option>
          <option value="4.5">★ 4.5 이상</option>
          <option value="4">★ 4.0 이상</option>
          <option value="3">★ 3.0 이상</option>
        </select>
        <select className="list-search" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="정렬">
          <option value="">기본순</option>
          <option value="rating">별점 높은 순</option>
          <option value="rating_asc">별점 낮은 순</option>
          <option value="reviews">리뷰 많은 순</option>
          <option value="reviews_asc">리뷰 적은 순</option>
        </select>
        <input type="search" className="list-search" value={keyword} onChange={(e) => setKeyword(e.target.value)}
          placeholder="장소 이름, 도시, 주소로 검색" aria-label="장소 검색" />
        </div>
      </div>
      {error ? (
        <EmptyState icon="⚠️" title="장소를 불러오지 못했어요" description={error}>
          <button type="button" className="btn" onClick={reload}>다시 시도</button>
        </EmptyState>
      ) : loading ? (
        <p className="list-count">불러오는 중…</p>
      ) : (
        <>
          <p className="list-count">{total}곳</p>
          {visiblePlaces.length === 0 ? (
            <EmptyState icon="🔍" title="검색 결과가 없어요" description="다른 검색어나 카테고리를 선택해 보세요." />
          ) : (
            <div className="pl-grid">
              {visiblePlaces.map((place) => <PlaceCard key={place.l_id} place={place} reviewSummary={summaryOfPlace(place)} />)}
            </div>
          )}

          {/* 페이지 번호: 2페이지 이상일 때만 보임 */}
          {pageCount > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8, margin: '32px 0' }}>
              <button type="button" className="btn btn--small" disabled={page === 1} onClick={() => goPage(page - 1)}>←</button>
              {pageNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`btn btn--small${num === page ? ' btn--primary' : ''}`}  // 지금 페이지는 색칠
                  onClick={() => goPage(num)}
                >
                  {num}
                </button>
              ))}
              <button type="button" className="btn btn--small" disabled={page === pageCount} onClick={() => goPage(page + 1)}>→</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
