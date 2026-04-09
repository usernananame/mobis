/**
 * @fileoverview 로그인 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: authenticate() (로컬 mock 전용 함수) 직접 호출
 * - 변경: login() (USE_API 체크 → API 우선 → mock fallback 통합 함수) 사용
 *
 * 통신 흐름:
 *   onSubmit → loginService() → USE_API 체크
 *     → true:  POST /api/v1/auth/login (JWT 토큰 발급 → localStorage 저장)
 *     → false: authenticate() 로컬 검증 (아이디/비밀번호 비어있지 않으면 성공)
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../AuthContext';
import type { LoginForm } from '../types';
// login: USE_API 분기를 내장한 통합 로그인 함수 (authService.ts에서 export)
import { login as loginService } from '../services/authService';

export const useLoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();                               // AuthContext의 login (상태 저장용)
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();
  const [showPassword, setShowPassword] = useState(false);   // 비밀번호 표시 토글
  const [failCount, setFailCount] = useState(0);             // 연속 실패 횟수
  const [error, setError] = useState('');                    // 에러 메시지
  const [locked, setLocked] = useState(false);               // 5회 실패 시 계정 잠금

  /**
   * 폼 제출 핸들러
   * - loginService()를 통해 API 또는 로컬 인증 시도
   * - 성공 시: AuthContext에 사용자 정보 저장 → 대시보드 이동
   * - 실패 시: 실패 횟수 증가 + 에러 메시지 표시
   */
  const onSubmit = async (data: LoginForm) => {
    if (locked) return;                                      // 잠금 상태면 제출 무시
    const result = await loginService(data.employeeId, data.password, failCount);
    if (result.success) {
      setError('');
      setFailCount(0);
      login({ id: data.employeeId, name: 'HANY' });         // AuthContext 상태 업데이트
      navigate('/dashboard');                                // 대시보드로 이동
    } else {
      setFailCount(result.failCount);
      setLocked(result.locked);
      setError(result.errorMessage);
    }
  };

  return {
    register, handleSubmit, errors,
    showPassword, setShowPassword,
    error, locked, onSubmit,
  };
};
