/**
 * @fileoverview 설정 페이지 커스텀 훅
 *
 * [변경 이력]
 * - 기존: 하드코딩된 프로필 데이터, handleSave/handlePasswordChange는 스낵바만 표시
 * - 변경: useEffect에서 fetchProfile() 호출 → 실제 프로필 데이터 로드
 *         handleSave()에서 saveProfile() API 호출
 *         handlePasswordChange()에서 changePassword() API 호출 (실패 시 에러 메시지)
 */

import { useState, useEffect } from 'react';
import { validatePasswordChange, fetchProfile, saveProfile, changePassword } from '../services/settingsService';

export const useSettingsPage = () => {
  const [profile, setProfile] = useState({ name: '관리자', department: '구매본부', phone: '010-1234-5678' });
  const [password, setPassword] = useState({ current: '', new_: '', confirm: '' });
  const [notifications, setNotifications] = useState({ email: true, inApp: true });
  const [language, setLanguage] = useState('ko');
  const [snackbar, setSnackbar] = useState({ open: false, message: '' });

  // API에서 프로필 로드
  useEffect(() => {
    let cancelled = false;
    fetchProfile().then(result => {
      if (!cancelled && result) {
        setProfile({ name: result.name, department: result.department, phone: result.phone || '' });
      }
    });
    return () => { cancelled = true; };
  }, []);

  const handleSave = async () => {
    await saveProfile(profile);
    setSnackbar({ open: true, message: '설정이 저장되었습니다.' });
  };

  const handlePasswordChange = async () => {
    const result = validatePasswordChange(password.new_, password.confirm);
    if (!result.valid) {
      setSnackbar({ open: true, message: result.errorMessage });
      return;
    }
    try {
      await changePassword(password.current, password.new_);
      setPassword({ current: '', new_: '', confirm: '' });
      setSnackbar({ open: true, message: '비밀번호가 변경되었습니다.' });
    } catch {
      setSnackbar({ open: true, message: '비밀번호 변경에 실패했습니다.' });
    }
  };

  return {
    profile, setProfile,
    password, setPassword,
    notifications, setNotifications,
    language, setLanguage,
    snackbar, setSnackbar,
    handleSave, handlePasswordChange,
  };
};
