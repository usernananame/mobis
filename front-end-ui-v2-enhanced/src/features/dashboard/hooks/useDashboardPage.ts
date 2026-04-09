/**
 * @fileoverview 대시보드 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: period 상태만 관리, 데이터 로딩 없음
 * - 변경: useEffect로 getDashboardStats() 호출 → API/mock 데이터를 state에 세팅
 *         기간(period) 변경 시 자동으로 데이터 재요청
 *
 * 데이터 흐름:
 *   컴포넌트 마운트 → useEffect → getDashboardStats() → setData()
 *   period 변경 → useEffect 재실행 → 데이터 갱신
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats, DashboardData } from '../services/dashboardService';
import {
  summaryCards, workItems, verificationStatus, actionAlerts,
} from '../data/dashboardData';

export const useDashboardPage = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState('3m');                // 기간 필터 (1w/1m/3m/all)
  const [loading, setLoading] = useState(true);              // 데이터 로딩 상태

  // mock 데이터를 초기값으로 설정 (API 응답 전까지 표시)
  const [data, setData] = useState<DashboardData>({
    summaryCards,
    workItems,
    verificationStatus,
    actionAlerts,
  });

  /**
   * 기간 변경 시 대시보드 데이터 재요청
   * - cancelled 플래그로 컴포넌트 언마운트 시 state 업데이트 방지
   * - getDashboardStats()는 USE_API에 따라 API/mock 자동 분기
   */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getDashboardStats().then(result => {
      if (!cancelled) {
        setData(result);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [period]);

  // data를 스프레드하여 summaryCards, workItems 등을 개별 프로퍼티로 반환
  return { navigate, period, setPeriod, loading, ...data };
};
