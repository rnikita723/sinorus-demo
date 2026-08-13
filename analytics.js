// analytics.js - SinoRus Behavioral Analytics v2.0
(function() {
  'use strict';
  
  if (!sessionStorage.getItem('auth')) return;
  
  const CONFIG = {
    heartbeatInterval: 30000,
    scrollThresholds: [25, 50, 75, 100],
    inactivityTimeout: 300000,
    maxEvents: 2000
  };
  
  const SESSION = {
    id: sessionStorage.getItem('session_id') || 'sess_' + Math.random().toString(36).substr(2, 9),
    user: sessionStorage.getItem('user') || 'anonymous',
    role: sessionStorage.getItem('role') || 'demo',
    startTime: Date.now(),
    views: [],
    lastActivity: Date.now()
  };
  
  // ====== СОХРАНЕНИЕ СОБЫТИЯ ======
  function saveEvent(event, data = {}) {
    const payload = {
      session_id: SESSION.id,
      user: SESSION.user,
      role: SESSION.role,
      event,
      data,
      url: window.location.pathname,
      timestamp: new Date().toISOString(),
      time_on_page: Math.floor((Date.now() - SESSION.startTime) / 1000)
    };
    
    const events = JSON.parse(localStorage.getItem('analytics_events') || '[]');
    events.push(payload);
    if (events.length > CONFIG.maxEvents) events.shift();
    localStorage.setItem('analytics_events', JSON.stringify(events));
    
    return payload;
  }
  
  // ====== 1. ОТСЛЕЖИВАНИЕ ПЕРЕХОДОВ МЕЖДУ ЭКРАНАМИ (АДМИНКА) ======
  function observeViewChanges() {
    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;
    
    let currentView = null;
    const observer = new MutationObserver(() => {
      const activeView = document.querySelector('.view.active');
      if (activeView) {
        const viewName = activeView.id.replace('view-', '');
        if (currentView !== viewName) {
          saveEvent('view_changed', { from: currentView, to: viewName });
          SESSION.views.push({ view: viewName, time: Date.now() });
          currentView = viewName;
        }
      }
    });
    observer.observe(mainContent, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  
  // ====== 2. ОТСЛЕЖИВАНИЕ КЛИКОВ ======
  function observeClicks() {
    document.addEventListener('click', e => {
      SESSION.lastActivity = Date.now();
      const target = e.target;
      
      // Навигация
      const navItem = target.closest('.nav-item[data-view]');
      if (navItem) {
        saveEvent('nav_click', { view: navItem.dataset.view });
        return;
      }
      
      // Кнопки
      const btn = target.closest('.btn');
      if (btn) {
        saveEvent('button_click', {
          text: btn.textContent.trim().substr(0, 50),
          class: btn.className.split(' ').find(c => c.startsWith('btn-')) || 'btn'
        });
        return;
      }
      
      // Модалки
      const modalTrigger = target.closest('[onclick*="openModal"]');
      if (modalTrigger) {
        const match = modalTrigger.getAttribute('onclick').match(/'([^']+)'/);
        if (match) saveEvent('modal_opened', { modal: match[1] });
        return;
      }
      
      // Карточки
      const card = target.closest('.card-hover, .kanban-card');
      if (card) {
        saveEvent('card_click', { 
          type: card.classList.contains('kanban-card') ? 'kanban' : 'card',
          text: card.textContent.trim().substr(0, 60)
        });
        return;
      }
      
      // Gantt bars
      const ganttBar = target.closest('.gantt-bar');
      if (ganttBar) {
        saveEvent('gantt_click', { label: ganttBar.textContent.trim() });
        return;
      }
      
      // Таблицы
      const tableRow = target.closest('tbody tr');
      if (tableRow) {
        saveEvent('table_row_click', { text: tableRow.textContent.trim().substr(0, 80) });
        return;
      }
    });
  }
  
  // ====== 3. ОТСЛЕЖИВАНИЕ СКРОЛЛА ======
  function observeScroll() {
    let maxScroll = 0;
    let lastThreshold = 0;
    
    window.addEventListener('scroll', () => {
      SESSION.lastActivity = Date.now();
      const scrollPercent = Math.floor(
        (window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight)) * 100
      );
      
      if (scrollPercent > maxScroll) {
        maxScroll = scrollPercent;
        CONFIG.scrollThresholds.forEach(threshold => {
          if (scrollPercent >= threshold && lastThreshold < threshold) {
            saveEvent('scroll_depth', { percent: threshold });
            lastThreshold = threshold;
          }
        });
      }
    });
  }
  
  // ====== 4. HEARTBEAT ======
  function startHeartbeat() {
    setInterval(() => {
      saveEvent('heartbeat', {
        time_on_page: Math.floor((Date.now() - SESSION.startTime) / 1000),
        views_count: SESSION.views.length
      });
    }, CONFIG.heartbeatInterval);
  }
  
  // ====== 5. AI CHAT ======
  function observeAIChat() {
    const chatInput = document.getElementById('chat-input');
    if (!chatInput) return;
    
    chatInput.addEventListener('keypress', e => {
      if (e.key === 'Enter' && chatInput.value.trim()) {
        saveEvent('ai_chat_message', {
          query: chatInput.value.trim().substr(0, 200),
          length: chatInput.value.trim().length
        });
      }
    });
    
    const chatFab = document.querySelector('.ai-chat-fab');
    if (chatFab) {
      chatFab.addEventListener('click', () => saveEvent('ai_chat_opened', {}));
    }
  }
  
  // ====== 6. КАЛЬКУЛЯТОР ======
  function observeCalculator() {
    const calcBtn = document.querySelector('[onclick*="calculateRental"]');
    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        const power = document.getElementById('calc-power')?.value;
        const days = document.getElementById('calc-days')?.value;
        saveEvent('calculator_used', { power, days });
      });
    }
    
    const slider = document.getElementById('discount-slider');
    if (slider) {
      slider.addEventListener('change', () => {
        saveEvent('whatif_slider', { value: slider.value });
      });
    }
  }
  
  // ====== 7. ПЕРЕКЛЮЧАТЕЛИ ======
  function observeSwitchers() {
    const roleSwitcher = document.getElementById('role-switcher');
    if (roleSwitcher) {
      roleSwitcher.addEventListener('change', e => {
        saveEvent('role_switched', { role: e.target.value });
      });
    }
    
    const currencySwitcher = document.getElementById('currency-switcher');
    if (currencySwitcher) {
      currencySwitcher.addEventListener('change', e => {
        saveEvent('currency_switched', { currency: e.target.value });
      });
    }
    
    const themeBtn = document.querySelector('[onclick*="toggleTheme"]');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => saveEvent('theme_toggled', {}));
    }
  }
  
  // ====== 8. COMMAND PALETTE ======
  function observeCommandPalette() {
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        saveEvent('command_palette_opened', {});
      }
    });
  }
  
  // ====== 9. МОБИЛЬНОЕ ПРИЛОЖЕНИЕ ======
  function observeMobile() {
    const screens = document.querySelectorAll('.screen');
    if (screens.length === 0) return;
    
    let currentScreen = null;
    const observer = new MutationObserver(() => {
      const activeScreen = document.querySelector('.screen.active');
      if (activeScreen) {
        const screenName = activeScreen.id.replace('screen-', '');
        if (currentScreen !== screenName) {
          saveEvent('mobile_screen_changed', { from: currentScreen, to: screenName });
          currentScreen = screenName;
        }
      }
    });
    
    const container = document.querySelector('.app-container');
    if (container) {
      observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    
    // Табы
    document.querySelectorAll('.tab-item').forEach(tab => {
      tab.addEventListener('click', () => {
        saveEvent('mobile_tab_click', { text: tab.textContent.trim() });
      });
    });
    
    // QR Scanner
    const scanBtn = document.querySelector('[onclick*="openScanner"]');
    if (scanBtn) {
      scanBtn.addEventListener('click', () => saveEvent('qr_scanner_opened', {}));
    }
    
    // Voice recording
    const voiceBtn = document.querySelector('.voice-btn');
    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => saveEvent('voice_recording_toggled', {}));
    }
  }
  
  // ====== 10. ЗАВЕРШЕНИЕ СЕССИИ ======
  function observeSessionEnd() {
    window.addEventListener('beforeunload', () => {
      saveEvent('session_end', {
        total_time: Math.floor((Date.now() - SESSION.startTime) / 1000),
        views_count: SESSION.views.length,
        views_list: SESSION.views.map(v => v.view)
      });
    });
  }
  
  // ====== 11. АКТИВНОСТЬ ПОЛЬЗОВАТЕЛЯ ======
  function observeActivity() {
    ['click', 'keypress', 'scroll', 'touchstart', 'mousemove'].forEach(evt => {
      document.addEventListener(evt, () => {
        SESSION.lastActivity = Date.now();
        sessionStorage.setItem('last_activity', Date.now().toString());
      });
    });
  }
  
  // ====== ИНИЦИАЛИЗАЦИЯ ======
  function init() {
    saveEvent('session_start', {
      url: window.location.href,
      referrer: document.referrer,
      user_agent: navigator.userAgent,
      screen: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language,
      platform: navigator.platform,
      is_mobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    });
    
    observeViewChanges();
    observeClicks();
    observeScroll();
    startHeartbeat();
    observeAIChat();
    observeCalculator();
    observeSwitchers();
    observeCommandPalette();
    observeMobile();
    observeSessionEnd();
    observeActivity();
    
    console.log('[SinoRus Analytics] Initialized', SESSION);
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  
  window.sinoAnalytics = { SESSION, saveEvent };
})();