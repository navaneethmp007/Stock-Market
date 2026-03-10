// Data & Progress Management
const APP_STATE_KEY = 'moneylab_state';

const defaultState = {
  streak: 0,
  lastVisitDate: null,
  stocksCompleted: 0,
  cryptoCompleted: 0,
  analysisCompleted: 0,
  lessonsUnlockDate: null, // Tracks when the current unlocked lesson was unlocked
  theme: 'light' // added
};

// Lessons Data
const LESSONS = {
  stocks: [
    { day: 1, title: 'What is a stock?', desc: 'A slice of ownership in a company.' },
    { day: 2, title: 'What is a share?', desc: 'The smallest unit of a stock.' },
    { day: 3, title: 'Why companies issue stocks', desc: 'To raise money for growth.' },
    { day: 4, title: 'What is a stock exchange?', desc: 'A market where stocks are traded.' },
    { day: 5, title: 'Why prices go up and down', desc: 'Supply and demand in the market.' }
  ],
  crypto: [
    { day: 1, title: 'What is Bitcoin', desc: 'Digital, decentralized money.' },
    { day: 2, title: 'What is blockchain', desc: 'A distributed digital ledger.' },
    { day: 3, title: 'Why Bitcoin has value', desc: 'Scarcity and network effect.' },
    { day: 4, title: 'What is mining', desc: 'Securing the network.' },
    { day: 5, title: 'What is a crypto wallet', desc: 'Where you store your keys.' },
    { day: 6, title: 'What are exchanges', desc: 'Where you buy and sell crypto.' }
  ],
  analysis: [
    { day: 1, title: 'Moving Average', desc: 'Smoothing out price trends.' },
    { day: 2, title: 'RSI', desc: 'Measuring momentum.' },
    { day: 3, title: 'MACD', desc: 'Trend-following momentum indicator.' },
    { day: 4, title: 'Trendlines', desc: 'Visualizing support & resistance.' },
    { day: 5, title: 'Support and Resistance', desc: 'Price floors and ceilings.' },
    { day: 6, title: 'Volume analysis', desc: 'The strength behind a price move.' }
  ]
};

// Utilities
function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

function loadState() {
  const saved = localStorage.getItem(APP_STATE_KEY);
  if (saved) {
    return { ...defaultState, ...JSON.parse(saved) };
  }
  return defaultState;
}

function saveState(state) {
  localStorage.setItem(APP_STATE_KEY, JSON.stringify(state));
}

function updateStreak(state) {
  const today = getTodayString();
  if (state.lastVisitDate === today) {
    return state; // Already visited today
  }
  
  if (!state.lastVisitDate) {
    // First visit
    state.streak = 1;
    state.lessonsUnlockDate = today;
  } else {
    const lastDate = new Date(state.lastVisitDate);
    const currDate = new Date(today);
    const diffTime = Math.abs(currDate - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    
    if (diffDays === 1) {
      // Consecutive day
      state.streak += 1;
    } else {
      // Streak broken
      state.streak = 1;
    }
    
    if (diffDays >= 1) {
      state.lessonsUnlockDate = today; // Allow new lesson unlock today
    }
  }
  
  state.lastVisitDate = today;
  saveState(state);
  return state;
}

// Helpers for News
function timeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + "y ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + "m ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + "d ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + "h ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + "m ago";
  return Math.floor(seconds) + "s ago";
}

function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe
       .replace(/&/g, "&amp;")
       .replace(/</g, "&lt;")
       .replace(/>/g, "&gt;")
       .replace(/"/g, "&quot;")
       .replace(/'/g, "&#039;");
}

const NEWS_API_KEY = 'YOUR_NEWSAPI_KEY';

function getMockNews() {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  
  return [
    {
      title: "US Interest Rates Expected to Hold Steady",
      source: "Financial Times",
      url: "#",
      publishedAt: today.toISOString(),
      summary: "The Federal Reserve indicated that it will not raise interest rates this quarter due to stabilizing inflation metrics."
    },
    {
      title: "Tech Giants Report Record Earnings for Q3",
      source: "Wall Street Journal",
      url: "#",
      publishedAt: new Date(today.getTime() - 2 * 60 * 60 * 1000).toISOString(),
      summary: "Major technology companies posted higher than expected quarterly revenues, driven by advancements in AI and cloud computing."
    },
    {
      title: "Bitcoin Halving Anticipation Grows Among Investors",
      source: "CoinDesk",
      url: "#",
      publishedAt: yesterday.toISOString(),
      summary: "Industry analysts forecast a potential supply shock as the Bitcoin network approaches its next halving event, cutting miner rewards by 50%."
    },
    {
      title: "Global Supply Chain Slowly Recovers",
      source: "Bloomberg",
      url: "#",
      publishedAt: twoDaysAgo.toISOString(),
      summary: "Shipping costs have stabilized and delivery times are returning to pre-pandemic averages across major global trade routes."
    }
  ];
}

async function fetchNews() {
  try {
    if (NEWS_API_KEY === 'YOUR_NEWSAPI_KEY') {
       localStorage.removeItem('cachedNews'); // Force refresh of dynamic local mock
       throw new Error("API Key not configured");
    }
    const res = await fetch(`https://newsapi.org/v2/everything?q=stocks OR finance OR bitcoin&sortBy=publishedAt&pageSize=10&apiKey=${NEWS_API_KEY}`);
    const j = await res.json();
    if (j.status === "error") throw new Error(j.message);
    localStorage.setItem('newsLastUpdated', new Date().toISOString());
    const articles = j.articles || [];
    const mapped = articles.map(a => ({
      title: a.title,
      source: a.source?.name,
      url: a.url,
      publishedAt: a.publishedAt,
      summary: a.description || ''
    }));
    localStorage.setItem('cachedNews', JSON.stringify(mapped));
    return mapped;
  } catch (e) {
    console.warn('news fetch failed, using cache or fallback', e);
    const cached = JSON.parse(localStorage.getItem('cachedNews') || '[]');
    if (cached.length > 0) return cached;
    return getMockNews();
  }
}

// Theme handling
function applyTheme(state) {
  if (state.theme === 'dark') {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
  
  const icon = document.querySelector('#theme-toggle i');
  if (icon) {
    if (state.theme === 'dark') {
      icon.className = 'fa-solid fa-sun';
    } else {
      icon.className = 'fa-solid fa-moon';
    }
  }
}


// Global App Initialization
document.addEventListener('DOMContentLoaded', () => {
  let state = loadState();
  state = updateStreak(state);
  
  // Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then(registration => {
        console.log('SW registered: ', registration.scope);
      }).catch(registrationError => {
        console.log('SW registration failed: ', registrationError);
      });
    });
  }

  // Theme Init & Toggle
  applyTheme(state);
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState(state);
      applyTheme(state);
    });
  }

  // Common UI elements across pages
  const streakEl = document.getElementById('streak-count');
  if (streakEl) streakEl.innerText = state.streak;

  // -- Dashboard (index.html) logic --
  if (window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/')) {
    const totalLessons = LESSONS.stocks.length + LESSONS.crypto.length + LESSONS.analysis.length;
    const completedLessons = state.stocksCompleted + state.cryptoCompleted + state.analysisCompleted;
    
    const lessonsCountEl = document.getElementById('lessons-count');
    if(lessonsCountEl) lessonsCountEl.innerText = `${completedLessons} / ${totalLessons} Lessons`;
    
    const progressPercent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
    
    const percentEl = document.getElementById('progress-percent');
    if(percentEl) percentEl.innerText = `${progressPercent}%`;

    const ring = document.getElementById('main-progress-ring');
    if (ring) {
      const radius = ring.r.baseVal.value;
      const circumference = radius * 2 * Math.PI;
      ring.style.strokeDasharray = `${circumference} ${circumference}`;
      ring.style.strokeDashoffset = circumference;
      setTimeout(() => {
        ring.style.strokeDashoffset = circumference - (progressPercent / 100) * circumference;
      }, 300);
    }

    // Update Today's Focus to next uncompleted stocks lesson, or wrap around
    const nextStockDay = Math.min(state.stocksCompleted + 1, LESSONS.stocks.length);
    const lesson = LESSONS.stocks[nextStockDay - 1]; // 0-indexed
    document.getElementById('stock-day').innerText = nextStockDay;
    document.getElementById('stock-topic').innerText = lesson.title;

    // Initialize JS effects
    initTiltEffect();
  }
  
  // -- News (news.html) logic --
  if (window.location.pathname.endsWith('news.html')) {
    const container = document.getElementById('news-container');
    const lastEl = document.getElementById('news-last-updated');
    if (container) {
      container.innerHTML = '<div style="text-align:center; padding: 20px;"><i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; color: var(--primary);"></i></div>';
      
      fetchNews().then(articles => {
        if (!articles.length) {
          container.innerHTML = '<p class="muted">No news available at the moment. Please check back later.</p>';
          return;
        }
        
        container.innerHTML = articles.map(article => {
          const d = new Date(article.publishedAt);
          const iso = d.toISOString();
          const rel = timeAgo(d);
          return `
            <article class="card news-card fade-in">
              <h3 style="margin-bottom: 8px;">${escapeHtml(article.title)}</h3>
              <div class="muted small" style="margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 8px;">
                <span style="background: rgba(15, 102, 240, 0.1); color: var(--primary); padding: 4px 8px; border-radius: 6px; font-weight: 600;">${escapeHtml(article.source || 'Unknown')}</span>
                <span style="display: flex; align-items: center;"><time datetime="${iso}">${rel} • ${d.toLocaleDateString()}</time></span>
              </div>
              <p style="margin-bottom: 16px;">${escapeHtml(article.summary || '')}</p>
              <a class="btn" href="${escapeHtml(article.url)}" target="_blank" rel="noopener">Read source <i class="fa-solid fa-external-link-alt" style="margin-left: 4px; font-size: 0.8em;"></i></a>
            </article>
          `;
        }).join('');
        
        if (lastEl) {
          const lu = localStorage.getItem('newsLastUpdated');
          if (lu) {
            const lud = new Date(lu);
            lastEl.innerHTML = `Last updated: <time datetime="${lu}">${timeAgo(lud)} • ${lud.toLocaleTimeString()}</time>`;
          }
        }
      });
    }
  }
});

function initTiltEffect() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  
  // Lazy load vanilla-tilt if not already loaded
  if (!window.VanillaTilt) {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/vanilla-tilt@1.7.2/dist/vanilla-tilt.min.js';
    script.onload = () => {
      VanillaTilt.init(document.querySelectorAll('.tilt-card, .card-tilt'), {
         max: 10,
         speed: 400,
         glare: true,
         "max-glare": 0.05,
         scale: 1.02
      });
    };
    document.head.appendChild(script);
  } else {
    VanillaTilt.init(document.querySelectorAll('.tilt-card, .card-tilt'), {
         max: 10,
         speed: 400,
         glare: true,
         "max-glare": 0.05,
         scale: 1.02
    });
  }
}
