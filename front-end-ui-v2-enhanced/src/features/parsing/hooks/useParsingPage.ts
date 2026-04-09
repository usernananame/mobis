/**
 * @fileoverview 파싱(견적서 업로드) 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: useState(initialFiles)로 mock 데이터 직접 사용, 업로드는 프로그레스 애니메이션만
 * - 변경: useEffect에서 fetchQuotations() 호출하여 백엔드 목록 로드
 *         handleFiles()에서 uploadQuotationFiles() → fetchQuotations()으로 업로드 후 목록 갱신
 *         API 실패 시 initialFiles(mock) fallback 유지
 *
 * 통신 흐름:
 *   마운트 → fetchQuotations() → GET /api/v1/quotations → setFiles()
 *   파일 드롭 → uploadQuotationFiles() → POST /api/v1/quotations/upload → 목록 갱신
 */

import { useState, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { C } from '../../../shared/constants/colors';
import { initialFiles } from '../data/mockData';
import type { FileItem, FileStatus, UploadQueueItem, SearchFilters, SortField, SortDirection } from '../types';
import {
  filterFiles,
  sortFiles,
  calculateCounts,
  isSearchActive as checkSearchActive,
  fetchQuotations,
  uploadQuotationFiles,
} from '../services/parsingService';
import { USE_API } from '../../../shared/api/config';

export const useParsingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [files, setFiles] = useState<FileItem[]>(initialFiles);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | FileStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [dragOver, setDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [drawerFile, setDrawerFile] = useState<FileItem | null>(null);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({ documentName: '', dateFrom: '', dateTo: '', uploader: '', department: '' });
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // API에서 파일 목록 로드
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchQuotations().then(result => {
      if (!cancelled) {
        setFiles(result.length > 0 ? result : initialFiles);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const filterParam = searchParams.get('filter') as FileStatus;
    if (filterParam && ['extracting', 'verifying', 'verified', 'analyzing', 'analyzed', 'failed'].includes(filterParam)) {
      setFilter(filterParam);
    }
  }, [searchParams]);

  const filteredAndSorted = (() => {
    const filtered = filterFiles(files, filter, searchQuery, searchFilters);
    return sortFiles(filtered, sortField, sortDirection);
  })();

  const counts = calculateCounts(files);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const fileArray = Array.from(fileList);
    const items: UploadQueueItem[] = fileArray.map(f => ({ file: f, progress: 0 }));
    setUploadQueue(prev => [...prev, ...items]);

    // 프로그레스 애니메이션
    items.forEach((_, i) => {
      let prog = 0;
      const iv = setInterval(() => {
        prog += Math.random() * 20;
        if (prog >= 100) { prog = 100; clearInterval(iv); }
        setUploadQueue(prev => prev.map((q, qi) => qi === prev.length - items.length + i ? { ...q, progress: Math.min(100, Math.round(prog)) } : q));
      }, 500);
    });

    // API 업로드 후 목록 새로고침
    if (USE_API) {
      try {
        await uploadQuotationFiles(fileArray);
        const updated = await fetchQuotations();
        if (updated.length > 0) setFiles(updated);
      } catch { /* fallback: 프로그레스 애니메이션만 표시 */ }
    }
  }, []);

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDirection('asc'); }
  };

  const isSearchActive = checkSearchActive(searchFilters);

  const statusCards: { key: 'all' | FileStatus; label: string; colorKey: string }[] = [
    { key: 'all', label: '전체', colorKey: C.dark },
    { key: 'extracting', label: '추출중', colorKey: C.orange },
    { key: 'verifying', label: '검증중', colorKey: C.blue },
    { key: 'verified', label: '검증완료', colorKey: C.green },
    { key: 'analyzing', label: '분석중', colorKey: C.purple },
    { key: 'analyzed', label: '분석완료', colorKey: '#34c759' },
    { key: 'failed', label: '실패', colorKey: C.red },
  ];

  return {
    navigate,
    files, filter, setFilter,
    searchQuery, setSearchQuery,
    selectedIds, setSelectedIds,
    dragOver, setDragOver,
    uploadQueue, setUploadQueue,
    drawerFile, setDrawerFile,
    searchDialogOpen, setSearchDialogOpen,
    searchFilters, setSearchFilters,
    sortField, sortDirection,
    filteredAndSorted, counts, isSearchActive, statusCards,
    handleFiles, handleSort,
  };
};
