/**
 * @fileoverview 기본 Axios 인스턴스 (레거시 서비스 호환용)
 *
 * [변경 이력]
 * - 기존: baseURL이 localhost:8000 (잘못된 포트)
 * - 변경: localhost:8080 (Spring Boot 실제 포트)으로 수정
 *
 * 참고: 대부분의 신규 서비스는 shared/api/apiClient.ts (baseURL: '/api/v1')를 사용합니다.
 *       이 파일은 src/services/ 하위의 레거시 서비스 모듈과의 호환을 위해 유지됩니다.
 */

import axios from 'axios';

/** 기본 API axios 인스턴스 — 환경변수 또는 Spring Boot 기본 포트(8080) 사용 */
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8080',
});

/** 매핑 서비스 전용 axios 인스턴스 — 별도 매핑 API 서버가 있을 경우 사용 */
export const mappingAxios = axios.create({
  baseURL: process.env.REACT_APP_MAPPING_API_URL || process.env.REACT_APP_API_URL || 'http://localhost:8080',
});

/** parsing 서비스에서 사용하는 별칭 */
export const baseApi = api;

export default api;
