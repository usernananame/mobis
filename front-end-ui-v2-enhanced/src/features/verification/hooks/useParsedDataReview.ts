/**
 * @fileoverview 검증(파싱 데이터 리뷰) 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: calculateVerificationCounts()만 호출 (mock 데이터 직접 참조)
 * - 변경: useEffect에서 loadVerificationData(quotationId) 호출 → API/mock 자동 분기
 *         handleSaveCorrected()에서 saveCorrectedValue() API 호출 후 로컬 state 업데이트
 *         URL 파라미터 ?quotationId=xxx 로 특정 견적서의 검증 데이터 로드
 */

import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { VerificationItem } from '../types';
import { calculateVerificationCounts, loadVerificationData, saveCorrectedValue } from '../services/verificationService';
import { mockVerificationData } from '../data/mockData';

export const useParsedDataReview = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const quotationId = searchParams.get('quotationId') || undefined;

  const [items, setItems] = useState<VerificationItem[]>(mockVerificationData);
  const [loading, setLoading] = useState(false);
  const [highlightedCell, setHighlightedCell] = useState<string>('');
  const [editDialog, setEditDialog] = useState<{ open: boolean; item?: VerificationItem }>({ open: false });
  const [correctedValue, setCorrectedValue] = useState('');
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadVerificationData(quotationId).then(result => {
      if (!cancelled) {
        setItems(result);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [quotationId]);

  const { totalCorrect, totalWarning, totalError } = calculateVerificationCounts(items);

  const handleCellHighlight = (cellRef: string) => {
    setHighlightedCell(cellRef);
    setTimeout(() => setHighlightedCell(''), 3000);
  };

  const handleSaveCorrected = async () => {
    if (editDialog.item && correctedValue) {
      await saveCorrectedValue(editDialog.item.id, correctedValue);
      setItems(prev => prev.map(item =>
        item.id === editDialog.item!.id
          ? { ...item, parsedValue: correctedValue, status: 'correct' as const }
          : item
      ));
      setEditDialog({ open: false });
      setCorrectedValue('');
    }
  };

  return {
    navigate,
    items, loading,
    highlightedCell, setHighlightedCell,
    editDialog, setEditDialog,
    correctedValue, setCorrectedValue,
    reportDialogOpen, setReportDialogOpen,
    totalCorrect, totalWarning, totalError,
    handleCellHighlight, handleSaveCorrected,
  };
};
