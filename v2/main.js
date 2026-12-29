document.documentElement.dataset.theme = 'vos-pulse'
try {
  localStorage.setItem('fitness-theme', 'vos-pulse')
  localStorage.setItem('fitness-theme-mode', 'manual')
} catch {}

// Lazy-load the existing Pulse entry after applying its theme.
import('../../../../vos-fitness/src/main.jsx')
