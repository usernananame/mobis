/**
 * @fileoverview 인사이트(AI 채팅) 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: createNewSession(), fetchAiResponse() 등 로컬 mock 함수 직접 호출
 * - 변경: fetchSessions(), createSession(), sendMessage() 통합 함수 사용
 *         useEffect에서 API 세션 목록 로드, handleSend에서 API로 AI 응답 요청
 *         API 실패 시 DUMMY_RESPONSES fallback (서비스 레이어에서 처리)
 */

import { useState, useRef, useEffect } from 'react';
import {
  fetchSessions,
  createSession,
  sendMessage,
  createUserMessage,
  addMessageToSession,
} from '../services/insightService';

export interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

export interface Session {
  id: string;
  title: string;
  date: string;
  messages: Message[];
}

export const EXAMPLE_CHIPS = ['A사 재료비 분석', '지난 분기 비교', '이상치 원인', '원가 구조 요약'];

const DEFAULT_SESSIONS: Session[] = [
  { id: '1', title: 'A사 견적 분석', date: '2026-02-20', messages: [] },
  { id: '2', title: '이상치 검토', date: '2026-02-18', messages: [] },
  { id: '3', title: '분기별 비교', date: '2026-02-15', messages: [] },
];

export const useInsightPage = () => {
  const [sessions, setSessions] = useState<Session[]>(DEFAULT_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string>('1');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // API에서 세션 목록 로드
  useEffect(() => {
    let cancelled = false;
    fetchSessions().then(result => {
      if (!cancelled && result.length > 0) {
        setSessions(result);
        setActiveSessionId(result[0].id);
      }
    });
    return () => { cancelled = true; };
  }, []);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages]);

  const handleSend = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;

    const userMsg = createUserMessage(msg);
    setSessions(prev => addMessageToSession(prev, activeSessionId, userMsg));
    setInput('');
    setLoading(true);

    try {
      const aiMsg = await sendMessage(activeSessionId, msg);
      setSessions(prev => addMessageToSession(prev, activeSessionId, aiMsg));
    } finally {
      setLoading(false);
    }
  };

  const handleNewSession = async () => {
    const newSession = await createSession();
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  return {
    sessions, activeSessionId, setActiveSessionId,
    input, setInput, loading, messagesEndRef,
    activeSession, handleSend, handleNewSession,
  };
};
