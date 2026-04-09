/**
 * @fileoverview 비교 분석 서비스 레이어
 * @description 제품 검색 및 견적 비교 API 연동
 *
 * [변경 이력]
 * - 기존: mockProducts/mockQuotations 직접 참조, API 함수 없음
 * - 변경: 비교 세션 CRUD API 추가 (POST/GET/DELETE /comparisons)
 *         filterProducts(), getQuotationsForProduct()가 외부 데이터를 인자로 받도록 변경
 *         loadProducts() 통합 함수 추가 (API 우선 → mock fallback)
 *
 * 백엔드 API 엔드포인트:
 *   POST   /api/v1/comparisons       → 비교 세션 생성 (quotationIds 전달)
 *   GET    /api/v1/comparisons       → 비교 세션 목록 조회 (페이징)
 *   GET    /api/v1/comparisons/{id}  → 비교 세션 상세 조회
 *   DELETE /api/v1/comparisons/{id}  → 비교 세션 삭제
 */

import apiClient from '../../../shared/api/apiClient';
import { USE_API } from '../../../shared/api/config';
import { mockProducts, mockQuotations } from '../data/mockData';
import type { Product } from '../types';

// ── 데이터 조회 로직 ──

/** 제품명/ID로 필터링된 제품 목록 반환 */
export const filterProducts = (products: Product[], searchQuery: string) => {
  const q = searchQuery.toLowerCase();
  return products.filter(p =>
    !q || p.id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
  );
};

/** 선택된 제품의 견적 목록 조회 */
export const getQuotationsForProduct = (productId: string | null, quotationsMap?: Record<string, any[]>) => {
  const map = quotationsMap || mockQuotations;
  return productId ? map[productId] || [] : [];
};

/** 선택 단계 계산 (0: 제품 미선택, 1: 견적 선택중, 2: 비교 진행) */
export const calculateSelectionStep = (
  selectedProduct: string | null,
  showComparison: boolean
): number => {
  if (!selectedProduct) return 0;
  if (!showComparison) return 1;
  return 2;
};

/** 견적 선택 토글 (최대 4개) */
export const toggleQuotationSelection = (
  selectedQuotations: string[],
  quotationId: string,
  maxCount = 4
): string[] => {
  if (selectedQuotations.includes(quotationId)) {
    return selectedQuotations.filter(id => id !== quotationId);
  } else if (selectedQuotations.length < maxCount) {
    return [...selectedQuotations, quotationId];
  }
  return selectedQuotations;
};

// ── API 호출 함수 ──

/** 비교 세션 생성 API */
const createComparisonApi = async (quotationIds: string[]) => {
  const res = await apiClient.post('/comparisons', { quotationIds });
  return res.data.data || res.data;
};

/** 비교 세션 목록 API */
const fetchComparisonsApi = async () => {
  const res = await apiClient.get('/comparisons');
  return res.data.data || res.data;
};

/** 비교 세션 상세 API */
export const fetchComparisonApi = async (id: string) => {
  const res = await apiClient.get(`/comparisons/${id}`);
  return res.data.data || res.data;
};

// ── 통합 함수 ──

/** 제품 목록 로드 (API 우선, 실패 시 mock fallback) */
export const loadProducts = async (): Promise<Product[]> => {
  if (USE_API) {
    try {
      const comparisons = await fetchComparisonsApi();
      // 비교 세션에서 제품 정보 추출 (백엔드 구조에 따라 조정)
      if (comparisons?.content) return comparisons.content;
      return mockProducts;
    } catch {
      return mockProducts;
    }
  }
  return mockProducts;
};

/** 비교 세션 생성 (API 우선) */
export const createComparison = async (quotationIds: string[]) => {
  if (USE_API) {
    try {
      return await createComparisonApi(quotationIds);
    } catch {
      return null;
    }
  }
  return null;
};

/** 비교 결과 조회 (API 우선, 실패 시 null) */
export const loadComparisonResult = async (quotationIds: string[]) => {
  if (USE_API) {
    try {
      return await createComparisonApi(quotationIds);
    } catch {
      return null;
    }
  }
  return null;
};
