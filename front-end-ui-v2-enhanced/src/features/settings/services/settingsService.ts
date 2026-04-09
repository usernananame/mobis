/**
 * @fileoverview 설정 서비스 레이어
 * @description 설정 검증, 프로필/비밀번호 API 연동
 *
 * [변경 이력]
 * - 기존: validatePasswordChange()만 존재, saveProfile()/changePassword()는 빈 TODO
 * - 변경: 프로필 조회/저장/비밀번호 변경 API 함수 추가
 *         USE_API 패턴 통합 함수 구현
 *
 * 백엔드 API 엔드포인트:
 *   GET /api/v1/users/me            → 내 프로필 조회
 *   PUT /api/v1/users/me            → 프로필 수정
 *   PUT /api/v1/users/me/password   → 비밀번호 변경
 */

import apiClient from '../../../shared/api/apiClient';
import { USE_API } from '../../../shared/api/config';

// ── 타입 ──

export interface ProfileData {
  name: string;
  department: string;
  phone: string;
}

export interface PasswordValidationResult {
  valid: boolean;
  errorMessage: string;
}

// ── 검증 로직 ──

/** 비밀번호 변경 유효성 검증 */
export const validatePasswordChange = (newPassword: string, confirmPassword: string): PasswordValidationResult => {
  if (newPassword !== confirmPassword) {
    return { valid: false, errorMessage: '새 비밀번호가 일치하지 않습니다.' };
  }
  if (newPassword.length < 8) {
    return { valid: false, errorMessage: '비밀번호는 8자 이상이어야 합니다.' };
  }
  return { valid: true, errorMessage: '' };
};

// ── API 호출 함수 ──

/** 프로필 조회 API */
const fetchProfileApi = async (): Promise<ProfileData> => {
  const res = await apiClient.get('/users/me');
  return res.data.data || res.data;
};

/** 프로필 저장 API */
const saveProfileApi = async (profile: ProfileData): Promise<void> => {
  await apiClient.put('/users/me', profile);
};

/** 비밀번호 변경 API */
const changePasswordApi = async (currentPassword: string, newPassword: string): Promise<void> => {
  await apiClient.put('/users/me/password', { currentPassword, newPassword });
};

// ── 통합 함수 ──

/** 프로필 조회 (API 우선, 실패 시 null) */
export const fetchProfile = async (): Promise<ProfileData | null> => {
  if (USE_API) {
    try {
      return await fetchProfileApi();
    } catch {
      return null;
    }
  }
  return null;
};

/** 프로필 저장 (API 우선, 실패 시 무시) */
export const saveProfile = async (profile: ProfileData): Promise<void> => {
  if (USE_API) {
    try {
      await saveProfileApi(profile);
    } catch { /* fallback: 로컬에서만 처리 */ }
  }
};

/** 비밀번호 변경 (API 우선, 실패 시 에러 throw) */
export const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
  if (USE_API) {
    await changePasswordApi(currentPassword, newPassword);
    return;
  }
  // fallback: 로컬에서는 성공으로 처리
};
