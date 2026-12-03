// [로그인] 로그인 상태 보관소. 다른 사람은 const { user } = useAuth() 로 "누가 로그인했는지"만 가져다 쓰면 됩니다.
// user 는 항상 객체입니다. 로그인하지 않았으면 손님(user_id 0)이고, 로그인 여부는 isLoggedIn 으로 확인하세요.
// 샘플 모드/서버 모드 구분은 api/authApi.js 가 맡고, 여기서는 결과(user)를 보관만 합니다.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, GUEST_USER } from '../api/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(authApi.initialUser);
  const [ready, setReady] = useState(false);   // 앱 시작 때 저장된 토큰 확인이 끝났는지
  const navigate = useNavigate();
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    authApi.restoreUser().then(setUser).finally(() => setReady(true));
  }, []);

  // 서버가 토큰을 거부하면(api/client.js 의 'auth:expired') 손님으로 바꾸고 로그인 화면으로 보냅니다.
  // 이미 손님이면(앱 시작 때 오래된 토큰 정리 등) 화면은 그대로 둡니다.
  useEffect(() => {
    const onExpired = () => {
      if (userRef.current.user_id === GUEST_USER.user_id) return;
      setUser(GUEST_USER);
      navigate('/login', { state: { expired: true } });
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [navigate]);

  // 로그인/가입에 실패하면 Error(message) 를 던집니다. 화면에서 catch 해서 보여주세요.
  async function login(email, password) {
    setUser(await authApi.login(email, password));
  }

  async function register(email, name, password) {
    await authApi.register(email, name, password);
  }

  // 내 정보 수정: 실패하면 Error(message) 를 던집니다.
  async function updateName(name) {
    setUser(await authApi.updateName(name));
  }

  async function changePassword(currentPw, newPw) {
    await authApi.changePassword(currentPw, newPw);
  }

  async function logout() {
    setUser(await authApi.logout());
  }

  const value = { user, ready, isLoggedIn: user.user_id !== GUEST_USER.user_id, login, register, logout, updateName, changePassword };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있습니다');
  return ctx;
}