// auth-guard.js - Session Protection v1.0
(function() {
  'use strict';
  
  const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 минут
  const CHECK_INTERVAL = 60 * 1000; // Проверка каждую минуту
  
  // ====== ПРОВЕРКА АВТОРИЗАЦИИ ======
  function checkAuth() {
    const isAuth = sessionStorage.getItem('auth') === 'true';
    const loginTime = sessionStorage.getItem('login_time');
    const lastActivity = parseInt(sessionStorage.getItem('last_activity') || '0');
    
    if (!isAuth) {
      redirectToLogin('not_authenticated');
      return;
    }
    
    // Проверка таймаута сессии
    if (lastActivity && (Date.now() - lastActivity > SESSION_TIMEOUT)) {
      sessionStorage.clear();
      alert('⏱ Сессия истекла из-за неактивности.\nПожалуйста, войдите снова.');
      redirectToLogin('session_timeout');
      return;
    }
    
    // Абсолютный таймаут (30 минут от входа)
    if (loginTime) {
      const elapsed = Date.now() - new Date(loginTime).getTime();
      if (elapsed > SESSION_TIMEOUT) {
        sessionStorage.clear();
        alert('⏱ Демо-сессия завершена (30 минут).\nСпасибо за просмотр!');
        redirectToLogin('session_expired');
        return;
      }
    }
  }
  
  function redirectToLogin(reason) {
    console.log('[Auth Guard] Redirecting to login:', reason);
    const baseUrl = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
    window.location.href = baseUrl + 'index.html';
  }
  
  // ====== КНОПКА ВЫХОДА ======
  function addLogoutButton() {
    const user = sessionStorage.getItem('user') || 'demo';
    const btn = document.createElement('button');
    btn.innerHTML = '🚪 Выход';
    btn.title = `Пользователь: ${user}`;
    btn.style.cssText = `
      position: fixed; top: 12px; right: 12px; z-index: 9999;
      padding: 8px 14px; font-size: 12px; font-weight: 600;
      background: rgba(255,69,58,0.9); color: white;
      border: none; border-radius: 8px; cursor: pointer;
      box-shadow: 0 4px 12px rgba(255,69,58,0.3);
      font-family: 'Inter', sans-serif;
      backdrop-filter: blur(10px);
      transition: all 0.2s;
    `;
    btn.onmouseenter = () => { btn.style.transform = 'translateY(-2px)'; };
    btn.onmouseleave = () => { btn.style.transform = 'translateY(0)'; };
    btn.onclick = () => {
      if (confirm('Выйти из демо-сессии?')) {
        sessionStorage.clear();
        window.location.href = 'index.html';
      }
    };
    document.body.appendChild(btn);
  }
  
  // ====== ТАЙМЕР СЕССИИ ======
  function addSessionTimer() {
    const timer = document.createElement('div');
    timer.style.cssText = `
      position: fixed; bottom: 12px; right: 12px; z-index: 9999;
      padding: 6px 12px; font-size: 11px; font-weight: 500;
      background: rgba(0,0,0,0.6); color: white;
      border-radius: 20px; font-family: 'JetBrains Mono', monospace;
      backdrop-filter: blur(10px);
    `;
    document.body.appendChild(timer);
    
    function updateTimer() {
      const loginTime = sessionStorage.getItem('login_time');
      if (!loginTime) return;
      const elapsed = Math.floor((Date.now() - new Date(loginTime).getTime()) / 1000);
      const remaining = Math.max(0, 30 * 60 - elapsed);
      const min = Math.floor(remaining / 60);
      const sec = remaining % 60;
      timer.textContent = `⏱ ${min}:${sec.toString().padStart(2, '0')}`;
      
      if (remaining < 300) {
        timer.style.background = 'rgba(255,69,58,0.8)';
      }
      if (remaining === 0) {
        sessionStorage.clear();
        alert('⏱ Демо-сессия завершена.');
        window.location.href = 'index.html';
      }
    }
    
    updateTimer();
    setInterval(updateTimer, 1000);
  }
  
  // ====== ЗАПУСК ======
  function init() {
    checkAuth();
    addLogoutButton();
    addSessionTimer();
    
    // Периодическая проверка
    setInterval(checkAuth, CHECK_INTERVAL);
    
    console.log('[Auth Guard] Active for user:', sessionStorage.getItem('user'));
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();