/**
 * @fileoverview 검증 페이지 서비스 레이어
 * @description 검증 데이터 API 연동 및 집계 로직
 *
 * [변경 이력]
 * - 기존: mockVerificationData를 직접 import하여 반환, API 함수 없음
 * - 변경: 백엔드 검증 API 4개 추가 + USE_API 패턴 통합 함수 구현
 *         calculateVerificationCounts()가 인자로 items를 받도록 변경 (mock 의존 제거)
 *
 * 백엔드 API 엔드포인트:
 *   GET    /api/v1/quotations/{id}/verification   → 검증 결과 조회
 *   POST   /api/v1/quotations/{id}/verification   → 자동 검증 실행
 *   PUT    /api/v1/verifications/{id}/decision     → 승인/거부 판정
 *   PATCH  /api/v1/quotations/items/{id}           → 파싱 항목 교정값 저장
 */

import apiClient from '../../../shared/api/apiClient';
import { USE_API } from '../../../shared/api/config';
import { mockVerificationData } from '../data/mockData';
import type { VerificationItem } from '../types';

// ── 데이터 집계 로직 ──

/** 상태별 검증 항목 수 계산 */
export const calculateVerificationCounts = (items: VerificationItem[]) => {
  const totalCorrect = items.filter(item => item.status === 'correct').length;
  const totalWarning = items.filter(item => item.status === 'warning').length;
  const totalError = items.filter(item => item.status === 'error').length;
  return { totalCorrect, totalWarning, totalError };
};

// ── API 호출 함수 ──

/** 검증 결과 조회 API */
const fetchVerificationApi = async (quotationId: string): Promise<VerificationItem[]> => {
  const res = await apiClient.get(`/quotations/${quotationId}/verification`);
  const data = res.data.data || res.data;
  return data.items || data;
};

/** 검증 실행 API */
const submitVerificationApi = async (quotationId: string): Promise<VerificationItem[]> => {
  const res = await apiClient.post(`/quotations/${quotationId}/verification`);
  const data = res.data.data || res.data;
  return data.items || data;
};

/** 검증 판정(승인/거부) API */
const updateDecisionApi = async (verificationId: string, decision: { status: string; comment?: string }): Promise<void> => {
  await apiClient.put(`/verifications/${verificationId}/decision`, decision);
};

/** 교정값 저장 API */
const saveCorrectedValueApi = async (itemId: string, correctedValue: string): Promise<void> => {
  await apiClient.patch(`/quotations/items/${itemId}`, { correctedValue });
};

// ── 통합 함수 ──

/** 검증 데이터 로드 (API 우선, 실패 시 mock fallback) */
export const loadVerificationData = async (quotationId?: string): Promise<VerificationItem[]> => {
  if (USE_API && quotationId) {
    try {
      return await fetchVerificationApi(quotationId);
    } catch {
      return mockVerificationData;
    }
  }
  return mockVerificationData;
};

/** 검증 실행 (API 우선) */
export const submitVerification = async (quotationId: string): Promise<VerificationItem[]> => {
  if (USE_API) {
    try {
      return await submitVerificationApi(quotationId);
    } catch {
      return mockVerificationData;
    }
  }
  return mockVerificationData;
};

/** 검증 판정 업데이트 */
export const updateDecision = async (verificationId: string, decision: { status: string; comment?: string }): Promise<void> => {
  if (USE_API) {
    try {
      await updateDecisionApi(verificationId, decision);
    } catch { /* fallback: 로컬에서만 처리 */ }
  }
};

/** 교정값 저장 (API 우선, 실패 시 무시) */
export const saveCorrectedValue = async (itemId: string, value: string): Promise<void> => {
  if (USE_API) {
    try {
      await saveCorrectedValueApi(itemId, value);
    } catch { /* fallback: 로컬에서만 처리 */ }
  }
};
