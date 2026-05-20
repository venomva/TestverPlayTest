/* TestverQA — global client */
(function () {
  'use strict';

  // ====== Theme toggle ======
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('tvq-theme', next);
    });
  }

  // ====== Sidebar toggle ======
  const sbToggle = document.getElementById('sidebar-toggle');
  const sb = document.getElementById('app-sidebar');
  if (sbToggle && sb) {
    if (window.innerWidth < 980) sbToggle.style.display = 'grid';
    sbToggle.addEventListener('click', () => sb.classList.toggle('open'));
  }

  // ====== Reset state ======
  const resetBtn = document.getElementById('reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', async () => {
      if (!confirm('Reset all in-memory state to seed defaults?')) return;
      const r = await fetch('/api/reset', { method: 'POST' });
      if (r.ok) {
        toast('State reset to seed defaults', 'success');
        setTimeout(() => location.reload(), 600);
      } else toast('Reset failed', 'error');
    });
  }

  // ====== Toast ======
  window.toast = function (msg, type = 'info', duration = 3500) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.dataset.testid = 'toast-' + type;
    t.innerHTML = `<span>${msg}</span>`;
    stack.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(20px)';
      t.style.transition = 'all .25s';
      setTimeout(() => t.remove(), 250);
    }, duration);
  };

  // ====== Modal ======
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-modal-open]');
    if (open) {
      const id = open.getAttribute('data-modal-open');
      const m = document.getElementById(id);
      if (m) m.classList.add('show');
    }
    const close = e.target.closest('[data-modal-close]');
    if (close) {
      const m = close.closest('.modal-backdrop');
      if (m) m.classList.remove('show');
    }
    if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
      e.target.classList.remove('show');
    }
  });

  // ====== Tabs ======
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const buttons = group.querySelectorAll('.tab-item');
    buttons.forEach(b => b.addEventListener('click', () => {
      buttons.forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const target = b.getAttribute('data-target');
      group.parentElement.querySelectorAll('.tab-pane').forEach(p => {
        p.classList.toggle('active', p.id === target);
      });
    }));
  });

  // ====== Accordion ======
  document.querySelectorAll('.accordion-trigger').forEach(t => {
    t.addEventListener('click', () => {
      t.parentElement.classList.toggle('open');
    });
  });

  // ====== Global search keyboard shortcut ======
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      const s = document.getElementById('global-search');
      if (s) s.focus();
    }
  });

  // ====== User-menu dropdown ======
  const userPill = document.getElementById('user-pill-btn');
  const userDropdown = document.getElementById('user-dropdown');
  if (userPill && userDropdown) {
    const userMenu = userPill.closest('.user-menu');
    const closeMenu = () => {
      userDropdown.setAttribute('hidden', '');
      userPill.setAttribute('aria-expanded', 'false');
      userMenu.classList.remove('open');
    };
    const openMenu = () => {
      userDropdown.removeAttribute('hidden');
      userPill.setAttribute('aria-expanded', 'true');
      userMenu.classList.add('open');
    };
    userPill.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !userDropdown.hasAttribute('hidden');
      isOpen ? closeMenu() : openMenu();
    });
    document.addEventListener('click', (e) => {
      if (!userMenu.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }
})();
