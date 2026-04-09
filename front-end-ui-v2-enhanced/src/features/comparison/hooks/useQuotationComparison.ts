/**
 * @fileoverview 견적 비교 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: mockProducts를 state 초기값으로 사용, startComparison()은 상태 변경만
 * - 변경: useEffect에서 loadProducts() 호출 → API/mock 자동 분기
 *         startComparison()에서 createComparison() API 호출 (비교 세션 서버 생성)
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockProducts, mockQuotations } from '../data/mockData';
import type { Product } from '../types';
import {
  filterProducts,
  getQuotationsForProduct,
  calculateSelectionStep,
  toggleQuotationSelection,
  loadProducts,
  createComparison,
} from '../services/comparisonService';

export const useQuotationComparison = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [selectedQuotations, setSelectedQuotations] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadProducts().then(result => {
      if (!cancelled && result.length > 0) setProducts(result);
    });
    return () => { cancelled = true; };
  }, []);

  const quotations = getQuotationsForProduct(selectedProduct, mockQuotations);
  const selectionStep = calculateSelectionStep(selectedProduct, showComparison);

  const toggleQuotation = (qId: string) => {
    setSelectedQuotations(prev => toggleQuotationSelection(prev, qId));
  };

  const resetSelection = () => {
    setSelectedProduct(null);
    setSelectedQuotations([]);
    setShowComparison(false);
  };

  const startComparison = async () => {
    if (selectedQuotations.length >= 2) {
      await createComparison(selectedQuotations);
    }
    setShowComparison(true);
  };

  const filteredProducts = filterProducts(products, searchQuery);

  return {
    navigate,
    selectedProduct, setSelectedProduct,
    selectedQuotations, setSelectedQuotations,
    searchOpen, setSearchOpen,
    searchQuery, setSearchQuery,
    quotations, selectionStep,
    toggleQuotation, resetSelection, filteredProducts,
    showComparison, startComparison,
  };
};
