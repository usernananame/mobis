/**
 * @fileoverview 대시보드 서비스 레이어
 * @description 대시보드 통계 데이터 API 연동 및 mock fallback
 *
 * [변경 이력]
 * - 기존: loadDashboardSummary()가 null을 반환하는 빈 껍데기
 * - 변경: 백엔드 GET /api/v1/dashboard/stats API 호출 → 프론트 UI 형식으로 변환
 *         API 실패 시 dashboardData.ts의 mock 데이터로 fallback
 *
 * 통신 흐름:
 *   getDashboardStats() → USE_API 체크
 *     → true:  GET /api/v1/dashboard/stats → transformApiData() → UI 데이터
 *     → false: getDefaultDashboardData() → dashboardData.ts mock 데이터
 *
 * 백엔드 응답 구조 (DashboardStats.java):
 *   { totalQuotations, parsedToday, pendingVerification, totalUsers,
 *     totalAmountThisMonth, statusBreakdown[], recentQuotations[] }
 */

import apiClient from '../../../shared/api/apiClient';
import { USE_API } from '../../../shared/api/config';
import {
  summaryCards as defaultSummaryCards,
  workItems as defaultWorkItems,
  verificationStatus as defaultVerificationStatus,
  actionAlerts as defaultActionAlerts,
} from '../data/dashboardData';

// ── 타입 정의 ──

/** 백엔드 statusBreakdown 배열 요소 타입 */
interface StatusCount {
  status: string;
  count: number;
}

/** 백엔드 GET /dashboard/stats 응답 타입 */
interface ApiDashboardStats {
  totalQuotations: number;          // 전체 견적서 수
  parsedToday: number;              // 오늘 파싱된 건수
  pendingVerification: number;      // 검증 대기 건수
  totalUsers: number;               // 총 사용자 수
  totalAmountThisMonth: number;     // 이번달 총 금액
  statusBreakdown: StatusCount[];   // 상태별 견적서 수 집계
  recentQuotations: Array<{         // 최근 견적서 목록
    id: number;
    filename: string;
    status: string;
    uploaderName: string;
    createdAt: string;
  }>;
}

/** 프론트엔드 대시보드 UI에서 사용하는 데이터 구조 */
export interface DashboardData {
  summaryCards: typeof defaultSummaryCards;             // 상단 요약 카드 4개
  workItems: typeof defaultWorkItems;                  // 내 작업 현황 카드
  verificationStatus: typeof defaultVerificationStatus; // 검증 현황 도넛 차트
  actionAlerts: typeof defaultActionAlerts;             // 업무 알림 목록
}

// ── 상태 라벨 매핑 (백엔드 status → UI 표시 정보) ──

const statusLabelMap: Record<string, { label: string; icon: string; color: string; filter: string }> = {
  extracting: { label: '추출중', icon: '⏳', color: '#ff9800', filter: 'extracting' },
  verifying:  { label: '검증중', icon: '🔍', color: '#2196f3', filter: 'verifying' },
  verified:   { label: '검증완료', icon: '✅', color: '#4caf50', filter: 'verified' },
  analyzing:  { label: '분석중', icon: '🔬', color: '#9c27b0', filter: 'analyzing' },
  analyzed:   { label: '분석완료', icon: '📊', color: '#34c759', filter: 'analyzed' },
  failed:     { label: '실패', icon: '❌', color: '#f44336', filter: 'failed' },
};

/**
 * 백엔드 API 응답을 프론트엔드 DashboardData 형식으로 변환
 * - statusBreakdown → workItems (상태별 건수 카드)
 * - 숫자 필드들 → summaryCards (상단 요약 카드)
 * - verificationStatus, actionAlerts는 아직 백엔드 미지원 → mock 유지
 */
const transformApiData = (api: ApiDashboardStats): DashboardData => {
  // statusBreakdown 배열을 { status: count } 맵으로 변환
  const statusMap: Record<string, number> = {};
  api.statusBreakdown.forEach(s => {
    statusMap[s.status.toLowerCase()] = s.count;
  });

  // 상태별 작업 카드 생성 (statusLabelMap 기반)
  const workItems = Object.entries(statusLabelMap).map(([status, meta]) => ({
    status,
    label: meta.label,
    count: statusMap[status] || 0,
    icon: meta.icon,
    color: meta.color,
    filter: meta.filter,
  }));

  // 상단 요약 카드 생성 (API 실시간 데이터 반영)
  const summaryCards = [
    { label: '총 견적서', value: `${api.totalQuotations}건`, icon: '📄', color: '#e60012' },
    { label: '오늘 파싱', value: `${api.parsedToday}건`, icon: '✅', color: '#0056a6' },
    { label: '검증 대기', value: `${api.pendingVerification}건`, icon: '⚠️', color: '#0070d4' },
    { label: '이번달 총액', value: `₩${(api.totalAmountThisMonth / 10000).toFixed(1)}만`, icon: '💰', color: '#2196f3' },
  ];

  return {
    summaryCards,
    workItems,
    verificationStatus: defaultVerificationStatus,  // 백엔드 미지원 → mock 유지
    actionAlerts: defaultActionAlerts,              // 백엔드 미지원 → mock 유지
  };
};

// ── mock fallback 데이터 ──

/** API 실패 시 또는 USE_API=false 시 사용되는 기본 데이터 */
const getDefaultDashboardData = (): DashboardData => ({
  summaryCards: defaultSummaryCards,
  workItems: defaultWorkItems,
  verificationStatus: defaultVerificationStatus,
  actionAlerts: defaultActionAlerts,
});

// ── API 호출 ──

/** 백엔드 대시보드 통계 API 호출 (GET /api/v1/dashboard/stats) */
const fetchDashboardStatsApi = async (): Promise<ApiDashboardStats> => {
  const res = await apiClient.get('/dashboard/stats');
  return res.data.data || res.data;   // ApiResponse 래퍼 구조 대응
};

// ── 통합 함수 (훅에서 호출) ──

/**
 * 대시보드 통계 데이터 조회 (USE_API 패턴)
 * - USE_API=true:  API 호출 → 성공 시 transformApiData(), 실패 시 mock fallback
 * - USE_API=false: mock 데이터 즉시 반환 (GitHub Pages 등 정적 배포 환경)
 */
export const getDashboardStats = async (): Promise<DashboardData> => {
  if (USE_API) {
    try {
      const api = await fetchDashboardStatsApi();
      return transformApiData(api);
    } catch {
      return getDefaultDashboardData();
    }
  }
  return getDefaultDashboardData();
};
