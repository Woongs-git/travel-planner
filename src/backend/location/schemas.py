# [장소] 요청/응답 모양 (Pydantic). API 명세서 38~43번과 같게 맞췄습니다.
from datetime import datetime
from typing import Optional

from pydantic import AliasChoices, BaseModel, Field


# ───────── 장소 (조회만 가능) ─────────

class LocationListOut(BaseModel):
    """38 GET /locations 응답 배열의 한 칸"""
    l_id: int
    l_category: str
    l_name: str
    l_city: str
    l_add: str
    l_image: Optional[str] = None  # 프론트 photos.js 의 키 이름
    avg_rating: float = 0          # DB에 없음, 리뷰로 계산
    review_count: int = 0          # DB에 없음, 리뷰로 계산

    model_config = {"from_attributes": True}


class LocationPageOut(BaseModel):
    """38 GET /locations 응답: 이 페이지의 장소들 + 조건에 맞는 전체 개수(페이지 번호 계산용)"""
    items: list[LocationListOut]
    total: int


class LocationDetailOut(BaseModel):
    """39 GET /locations/{l_id} 응답"""
    l_id: int
    l_category: str
    l_name: str
    l_add: str
    l_telno: Optional[str] = None
    l_start: Optional[str] = None  # 맛집=오픈시간, 숙소=체크인
    l_end: Optional[str] = None    # 맛집=마감시간, 숙소=체크아웃
    l_intro: Optional[str] = None
    l_city: str
    l_image: Optional[str] = None  # 프론트 photos.js 의 키 이름
    l_lat: Optional[float] = None  # 위도 (구글지도 표시용)
    l_lng: Optional[float] = None  # 경도 (구글지도 표시용)
    avg_rating: float = 0
    review_count: int = 0

    model_config = {"from_attributes": True}


# ───────── 리뷰 ─────────

class ReviewIn(BaseModel):
    """41 리뷰 작성 / 42 리뷰 수정 요청 Body"""
    lr_rating: int = Field(ge=1, le=5)   # 별점 1~5
    lr_content: Optional[str] = None


class ReviewOut(BaseModel):
    """40 리뷰 목록 한 칸 / 41 작성 결과 / 42 수정 결과"""
    lr_id: int
    u_id: int
    u_name: str                    # users 테이블에서 가져옴
    lr_rating: int
    lr_content: Optional[str] = None
    # DB 컬럼은 lr_create, 명세서 응답은 lr_created → 둘 다 받아서 lr_created로 내보냄
    lr_created: datetime = Field(validation_alias=AliasChoices("lr_create", "lr_created"))

    model_config = {"from_attributes": True}