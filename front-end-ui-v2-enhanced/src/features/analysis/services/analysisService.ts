/**
 * @fileoverview 분석 페이지 서비스 레이어
 * @description 분석 데이터 API 연동 및 localStorage 접근 로직
 *
 * [변경 이력]
 * - 기존: localStorage 접근 + excelData import만 존재, API 함수 없음
 * - 변경: 분석 결과 API, 파싱 노트 CRUD API, 셀 수정 배치 API 추가
 *         USE_API 패턴 통합 함수 구현 + localStorage fallback 유지
 *
 * 백엔드 API 엔드포인트:
 *   GET    /api/v1/quotations/{id}/analysis          → 분석 결과 조회
 *   GET    /api/v1/quotations/notes/file/{fileId}    → 파싱 노트 목록
 *   POST   /api/v1/quotations/notes                  → 파싱 노트 생성
 *   DELETE /api/v1/quotations/notes/{noteId}         → 파싱 노트 삭제
 *   PATCH  /api/v1/quotations/items/batch            → 수정된 셀 일괄 저장
 */

import apiClient from '../../../shared/api/apiClient';
import { USE_API } from '../../../shared/api/config';
import { excelData } from '../data/excelData';

// ── localStorage 키 ──
const PARSING_NOTES_KEY = 'parsing-notes';
const ANALYSIS_NOTES_KEY = 'analysis-notes';

// ── localStorage 접근 ──

/** 파싱 노트 목록 로드 */
export const loadParsingNotes = (): any[] => {
  try {
    return JSON.parse(localStorage.getItem(PARSING_NOTES_KEY) || '[]');
  } catch {
    return [];
  }
};

/** 분석 노트 목록 로드 */
export const loadAnalysisNotes = (): any[] => {
  try {
    return JSON.parse(localStorage.getItem(ANALYSIS_NOTES_KEY) || '[]');
  } catch {
    return [];
  }
};

// ── 데이터 계산 로직 ──

/** HEAD_LINING 관련 파싱 노트 + 분석 노트의 총 개수 계산 */
export const calculateTotalNotesCount = (): number => {
  const parsingNotes = loadParsingNotes();
  const analysisNotes = loadAnalysisNotes();

  const headLiningParsingNotes = parsingNotes.filter(
    (note: any) => note && note.fileName && note.fileName.includes('HEAD_LINING')
  );

  return headLiningParsingNotes.length + analysisNotes.length;
};

/** 수정된 셀 키 생성 */
export const buildCellKey = (groupId: string, rowIdx: number, field: string): string => {
  return `${groupId}-${rowIdx}-${field}`;
};

/** 해당 항목이 간접비(overhead) 그룹인지 확인 */
export const isOverhead = (groupId: string): boolean => groupId === 'overhead';

/** excelData에서 항목명에 해당하는 데이터가 있는지 확인 */
export const hasExcelData = (itemName: string): boolean => {
  const name = itemName.replace(' ⚠️', '');
  return excelData.some(row => row.cols.some((col: any) => col.text && col.text.includes(name)));
};

/** excelData에서 항목명에 해당하는 행 인덱스 조회 */
export const findExcelRowIndex = (itemName: string): number => {
  return excelData.findIndex(row =>
    row.cols.some((col: any) => col.text && col.text.includes(itemName.replace(' ⚠️', '')))
  );
};

// ── API 호출 함수 ──

/** 분석 결과 조회 API */
const fetchAnalysisApi = async (quotationId: string) => {
  const res = await apiClient.get(`/quotations/${quotationId}/analysis`);
  return res.data.data || res.data;
};

/** 파싱 노트 목록 API 조회 */
const fetchParsingNotesApi = async (fileId: string) => {
  const res = await apiClient.get(`/quotations/notes/file/${fileId}`);
  return res.data.data || res.data;
};

/** 파싱 노트 생성 API */
const createParsingNoteApi = async (note: { fileId: string; content: string; noteType: string }) => {
  const res = await apiClient.post('/quotations/notes', note);
  return res.data.data || res.data;
};

/** 파싱 노트 삭제 API */
const deleteParsingNoteApi = async (noteId: string) => {
  await apiClient.delete(`/quotations/notes/${noteId}`);
};

// ── 통합 함수 ──

/** 분석 데이터 조회 (API 우선, 실패 시 null 반환) */
export const getAnalysis = async (quotationId?: string) => {
  if (USE_API && quotationId) {
    try {
      return await fetchAnalysisApi(quotationId);
    } catch {
      return null;
    }
  }
  return null;
};

/** 파싱 노트 목록 조회 (API 우선, 실패 시 localStorage fallback) */
export const getParsingNotes = async (fileId?: string): Promise<any[]> => {
  if (USE_API && fileId) {
    try {
      return await fetchParsingNotesApi(fileId);
    } catch {
      return loadParsingNotes();
    }
  }
  return loadParsingNotes();
};

/** 파싱 노트 생성 (API 우선, 실패 시 localStorage fallback) */
export const createParsingNote = async (note: { fileId: string; content: string; noteType: string }): Promise<any> => {
  if (USE_API) {
    try {
      return await createParsingNoteApi(note);
    } catch { /* fallback to localStorage in hook */ }
  }
  return null;
};

/** 파싱 노트 삭제 (API 우선) */
export const deleteParsingNote = async (noteId: string): Promise<void> => {
  if (USE_API) {
    try {
      await deleteParsingNoteApi(noteId);
    } catch { /* fallback: 로컬에서만 처리 */ }
  }
};

/** 수정된 셀 데이터를 서버에 저장 */
export const saveModifiedCells = async (modifiedCells: Record<string, string>): Promise<number> => {
  const count = Object.keys(modifiedCells).length;
  if (USE_API && count > 0) {
    try {
      await apiClient.patch('/quotations/items/batch', { cells: modifiedCells });
    } catch { /* fallback: 로컬에서만 처리 */ }
  }
  return count;
};
