/**
 * Global Student Hub - Main JavaScript
 * Comprehensive interactive tools for students worldwide
 * Version: 2.0.0
 */

'use strict';

// =============================================================================
// CONSTANTS & CONFIGURATION
// =============================================================================
const CONFIG = {
  STORAGE_PREFIX: 'gsh_',
  POMODORO_WORK: 25,
  POMODORO_SHORT_BREAK: 5,
  POMODORO_LONG_BREAK: 15,
  TOAST_DURATION: 3000,
  SEARCH_DEBOUNCE: 200,
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================
const utils = {
  debounce(fn, delay) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },

  throttle(fn, limit) {
    let inThrottle;
    return (...args) => {
      if (!inThrottle) {
        fn(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  },

  formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },

  formatNumber(n, decimals = 4) {
    if (isNaN(n) || !isFinite(n)) return 'Invalid';
    const abs = Math.abs(n);
    if (abs !== 0 && (abs < 0.001 || abs > 999999999)) {
      return n.toExponential(decimals);
    }
    const str = parseFloat(n.toFixed(decimals)).toString();
    return str;
  },

  storage: {
    get(key, fallback = null) {
      try {
        const val = localStorage.getItem(CONFIG.STORAGE_PREFIX + key);
        return val !== null ? JSON.parse(val) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try {
        localStorage.setItem(CONFIG.STORAGE_PREFIX + key, JSON.stringify(value));
        return true;
      } catch { return false; }
    },
    remove(key) {
      localStorage.removeItem(CONFIG.STORAGE_PREFIX + key);
    }
  },

  showToast(message, type = 'info', duration = CONFIG.TOAST_DURATION) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span class="toast-message">${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }
};

// =============================================================================
// THEME MANAGER
// =============================================================================
const themeManager = {
  init() {
    const saved = utils.storage.get('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    this.apply(theme);

    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => this.toggle());
    }

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!utils.storage.get('theme')) {
        this.apply(e.matches ? 'dark' : 'light');
      }
    });
  },

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    utils.storage.set('theme', theme);
    const toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme');
    this.apply(current === 'dark' ? 'light' : 'dark');
  }
};

// =============================================================================
// NAVIGATION
// =============================================================================
const navigation = {
  init() {
    const navbar = document.getElementById('navbar');
    const menuToggle = document.getElementById('menu-toggle');
    const navMenu = document.getElementById('nav-menu');

    // Scroll behavior
    window.addEventListener('scroll', utils.throttle(() => {
      if (navbar) {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
      }
      scrollTopButton.update();
      readingProgress.update();
    }, 100));

    // Mobile menu
    if (menuToggle && navMenu) {
      menuToggle.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('open');
        menuToggle.classList.toggle('open', isOpen);
        menuToggle.setAttribute('aria-expanded', isOpen);
      });

      // Close on link click
      navMenu.querySelectorAll('.navbar__link').forEach(link => {
        link.addEventListener('click', () => {
          navMenu.classList.remove('open');
          menuToggle.classList.remove('open');
        });
      });
    }

    // Active link on scroll
    this.initActiveLinks();

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
          e.preventDefault();
          const offset = 80;
          const top = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });
  },

  initActiveLinks() {
    const sections = document.querySelectorAll('section[id]');
    const links = document.querySelectorAll('.navbar__link[href^="#"]');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          links.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
          });
        }
      });
    }, { threshold: 0.3, rootMargin: '-80px 0px -80px 0px' });

    sections.forEach(section => observer.observe(section));
  }
};

// =============================================================================
// READING PROGRESS BAR
// =============================================================================
const readingProgress = {
  bar: null,
  init() {
    this.bar = document.getElementById('reading-progress');
  },
  update() {
    if (!this.bar) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    this.bar.style.width = `${Math.min(progress, 100)}%`;
  }
};

// =============================================================================
// SCROLL TO TOP
// =============================================================================
const scrollTopButton = {
  btn: null,
  init() {
    this.btn = document.getElementById('scroll-top');
    if (this.btn) {
      this.btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  },
  update() {
    if (this.btn) {
      this.btn.classList.toggle('visible', window.scrollY > 300);
    }
  }
};

// =============================================================================
// SEARCH FUNCTIONALITY
// =============================================================================
const searchManager = {
  data: [],
  activeInput: null,

  init() {
    this.buildIndex();

    // Hero search
    const heroInput = document.getElementById('hero-search');
    const heroBtn = document.getElementById('hero-search-btn');
    if (heroInput) {
      heroInput.addEventListener('input', utils.debounce((e) => this.performSearch(e.target.value), CONFIG.SEARCH_DEBOUNCE));
      heroInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.navigateToSearch(heroInput.value);
      });
    }
    if (heroBtn && heroInput) {
      heroBtn.addEventListener('click', () => this.navigateToSearch(heroInput.value));
    }

    // Navbar search
    const navInput = document.getElementById('nav-search');
    const navResults = document.getElementById('nav-search-results');
    if (navInput && navResults) {
      navInput.addEventListener('input', utils.debounce((e) => {
        const results = this.search(e.target.value);
        this.renderDropdown(results, navResults);
      }, CONFIG.SEARCH_DEBOUNCE));

      navInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.navigateToSearch(navInput.value);
        if (e.key === 'Escape') navResults.classList.remove('active');
      });

      document.addEventListener('click', (e) => {
        if (!navInput.contains(e.target) && !navResults.contains(e.target)) {
          navResults.classList.remove('active');
        }
      });
    }

    // Tag clicks
    document.querySelectorAll('.hero__tag').forEach(tag => {
      tag.addEventListener('click', () => {
        if (heroInput) {
          heroInput.value = tag.textContent;
          heroInput.focus();
        }
      });
    });

    // Global search topics filter
    this.initTopicsFilter();
  },

  buildIndex() {
    this.data = [
      { title: 'How to solve quadratic equations', category: 'Math', icon: '📐', keywords: ['quadratic', 'algebra', 'equations', 'math'] },
      { title: 'Pythagorean theorem calculator', category: 'Math', icon: '📐', keywords: ['pythagorean', 'triangle', 'geometry'] },
      { title: 'Derivatives and differentiation rules', category: 'Math', icon: '📐', keywords: ['calculus', 'derivative', 'differentiation'] },
      { title: 'Integrals and integration techniques', category: 'Math', icon: '📐', keywords: ['calculus', 'integral', 'integration'] },
      { title: 'Statistics and probability basics', category: 'Math', icon: '📐', keywords: ['statistics', 'probability', 'data'] },
      { title: 'Photosynthesis process explained', category: 'Biology', icon: '🧬', keywords: ['photosynthesis', 'plants', 'biology', 'chlorophyll'] },
      { title: 'DNA replication steps', category: 'Biology', icon: '🧬', keywords: ['dna', 'replication', 'genetics', 'biology'] },
      { title: 'Cell division - mitosis and meiosis', category: 'Biology', icon: '🧬', keywords: ['mitosis', 'meiosis', 'cell', 'division'] },
      { title: 'Human digestive system', category: 'Biology', icon: '🧬', keywords: ['digestive', 'human body', 'biology'] },
      { title: "Newton's laws of motion", category: 'Physics', icon: '⚗️', keywords: ['newton', 'laws', 'motion', 'physics'] },
      { title: 'Ohm\'s law and circuits', category: 'Physics', icon: '⚗️', keywords: ['ohm', 'electricity', 'circuits', 'resistance'] },
      { title: 'Electromagnetic waves spectrum', category: 'Physics', icon: '⚗️', keywords: ['electromagnetic', 'waves', 'spectrum', 'light'] },
      { title: 'Periodic table of elements', category: 'Chemistry', icon: '🧪', keywords: ['periodic table', 'elements', 'chemistry'] },
      { title: 'Balancing chemical equations', category: 'Chemistry', icon: '🧪', keywords: ['chemical equations', 'balancing', 'chemistry'] },
      { title: 'Organic chemistry functional groups', category: 'Chemistry', icon: '🧪', keywords: ['organic', 'functional groups', 'chemistry'] },
      { title: 'French Revolution causes and effects', category: 'History', icon: '🏛️', keywords: ['french revolution', 'history', 'causes'] },
      { title: 'World War 2 timeline and key events', category: 'History', icon: '🏛️', keywords: ['world war 2', 'ww2', 'history', 'timeline'] },
      { title: 'Ancient Rome civilization', category: 'History', icon: '🏛️', keywords: ['ancient rome', 'roman empire', 'history'] },
      { title: 'Essay writing guide and structure', category: 'English', icon: '📚', keywords: ['essay', 'writing', 'english', 'structure'] },
      { title: 'Grammar rules and common mistakes', category: 'English', icon: '📚', keywords: ['grammar', 'english', 'writing', 'rules'] },
      { title: 'SAT exam preparation tips', category: 'Exam Prep', icon: '📝', keywords: ['sat', 'exam prep', 'college', 'test'] },
      { title: 'IELTS exam tips and strategies', category: 'Exam Prep', icon: '📝', keywords: ['ielts', 'english test', 'exam', 'band score'] },
      { title: 'TOEFL exam guide', category: 'Exam Prep', icon: '📝', keywords: ['toefl', 'english test', 'exam'] },
      { title: 'GRE exam preparation', category: 'Exam Prep', icon: '📝', keywords: ['gre', 'graduate', 'exam prep'] },
      { title: 'Programming in Python for beginners', category: 'Computer Science', icon: '💻', keywords: ['python', 'programming', 'coding', 'beginners'] },
      { title: 'Introduction to algorithms', category: 'Computer Science', icon: '💻', keywords: ['algorithms', 'computer science', 'data structures'] },
      { title: 'Supply and demand economics', category: 'Economics', icon: '💰', keywords: ['supply', 'demand', 'economics', 'market'] },
      { title: 'World geography countries and capitals', category: 'Geography', icon: '🌍', keywords: ['geography', 'countries', 'capitals', 'world'] },
      { title: 'Climate change and global warming', category: 'Geography', icon: '🌍', keywords: ['climate change', 'global warming', 'environment'] },
      { title: 'Spanish language basics for beginners', category: 'Languages', icon: '🌐', keywords: ['spanish', 'language', 'beginners', 'learn'] },
      { title: 'Mandarin Chinese for students', category: 'Languages', icon: '🌐', keywords: ['chinese', 'mandarin', 'language', 'learn'] },
      { title: 'Unit converter tool', category: 'Tools', icon: '🛠️', keywords: ['unit converter', 'conversion', 'metric', 'imperial'] },
      { title: 'GPA calculator online', category: 'Tools', icon: '🛠️', keywords: ['gpa', 'calculator', 'grades', 'academic'] },
      { title: 'Pomodoro study timer', category: 'Tools', icon: '🛠️', keywords: ['pomodoro', 'timer', 'study', 'focus'] },
    ];
  },

  search(query) {
    if (!query || query.trim().length < 2) return [];
    const q = query.toLowerCase().trim();
    return this.data.filter(item =>
      item.title.toLowerCase().includes(q) ||
      item.keywords.some(kw => kw.toLowerCase().includes(q)) ||
      item.category.toLowerCase().includes(q)
    ).slice(0, 8);
  },

  renderDropdown(results, container) {
    if (results.length === 0) {
      container.classList.remove('active');
      return;
    }
    container.innerHTML = results.map(r => `
      <div class="search-result-item" data-title="${r.title}">
        <span class="search-result-icon">${r.icon}</span>
        <div class="search-result-text">
          <strong>${r.title}</strong>
          <span>${r.category}</span>
        </div>
      </div>
    `).join('');
    container.classList.add('active');

    container.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', () => {
        utils.showToast(`Searching: ${item.dataset.title}`, 'info');
        container.classList.remove('active');
      });
    });
  },

  performSearch(query) {
    const results = this.search(query);
    // Highlight matching topics on the page
    document.querySelectorAll('.topic-item').forEach(item => {
      const text = item.querySelector('.topic-item__text')?.textContent.toLowerCase() || '';
      const q = query.toLowerCase();
      if (q && !text.includes(q)) {
        item.style.display = 'none';
      } else {
        item.style.display = '';
      }
    });
  },

  navigateToSearch(query) {
    if (query.trim()) {
      const topicsSection = document.getElementById('topics');
      if (topicsSection) {
        topicsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        this.performSearch(query);
      }
      utils.showToast(`Showing results for: "${query}"`, 'info');
    }
  },

  initTopicsFilter() {
    const allTopics = document.querySelectorAll('.topic-item');
    // Restore all topics visibility
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        allTopics.forEach(t => t.style.display = '');
      }
    });
  }
};

// =============================================================================
// UNIT CONVERTER
// =============================================================================
const unitConverter = {
  conversions: {
    length: {
      units: ['mm', 'cm', 'm', 'km', 'in', 'ft', 'yd', 'mi'],
      labels: ['Millimeter (mm)', 'Centimeter (cm)', 'Meter (m)', 'Kilometer (km)', 'Inch (in)', 'Foot (ft)', 'Yard (yd)', 'Mile (mi)'],
      toBase: [0.001, 0.01, 1, 1000, 0.0254, 0.3048, 0.9144, 1609.344],
    },
    weight: {
      units: ['mg', 'g', 'kg', 't', 'oz', 'lb', 'stone'],
      labels: ['Milligram (mg)', 'Gram (g)', 'Kilogram (kg)', 'Tonne (t)', 'Ounce (oz)', 'Pound (lb)', 'Stone'],
      toBase: [0.000001, 0.001, 1, 1000, 0.0283495, 0.453592, 6.35029],
    },
    temperature: {
      units: ['C', 'F', 'K'],
      labels: ['Celsius (°C)', 'Fahrenheit (°F)', 'Kelvin (K)'],
      toBase: null, // Custom conversion
    },
    area: {
      units: ['mm²', 'cm²', 'm²', 'km²', 'in²', 'ft²', 'acre', 'ha'],
      labels: ['Sq Millimeter', 'Sq Centimeter', 'Sq Meter', 'Sq Kilometer', 'Sq Inch', 'Sq Foot', 'Acre', 'Hectare'],
      toBase: [0.000001, 0.0001, 1, 1000000, 0.00064516, 0.092903, 4046.86, 10000],
    },
    volume: {
      units: ['ml', 'L', 'm³', 'tsp', 'tbsp', 'fl oz', 'cup', 'pt', 'qt', 'gal'],
      labels: ['Milliliter (ml)', 'Liter (L)', 'Cubic Meter (m³)', 'Teaspoon', 'Tablespoon', 'Fluid Ounce', 'Cup', 'Pint', 'Quart', 'Gallon'],
      toBase: [0.001, 1, 1000, 0.00492892, 0.0147868, 0.0295735, 0.236588, 0.473176, 0.946353, 3.78541],
    },
    speed: {
      units: ['m/s', 'km/h', 'mph', 'knot', 'ft/s'],
      labels: ['Meters/sec (m/s)', 'Km/hour (km/h)', 'Miles/hour (mph)', 'Knot', 'Feet/sec (ft/s)'],
      toBase: [1, 0.277778, 0.44704, 0.514444, 0.3048],
    },
    time: {
      units: ['ms', 's', 'min', 'h', 'day', 'wk', 'mo', 'yr'],
      labels: ['Millisecond', 'Second', 'Minute', 'Hour', 'Day', 'Week', 'Month (avg)', 'Year'],
      toBase: [0.001, 1, 60, 3600, 86400, 604800, 2629746, 31556952],
    },
    data: {
      units: ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'PB'],
      labels: ['Bit', 'Byte (B)', 'Kilobyte (KB)', 'Megabyte (MB)', 'Gigabyte (GB)', 'Terabyte (TB)', 'Petabyte (PB)'],
      toBase: [0.125, 1, 1024, 1048576, 1073741824, 1099511627776, 1.12589990684e15],
    }
  },

  init() {
    this.render();
  },

  render() {
    const container = document.getElementById('unit-converter');
    if (!container) return;

    // Build category select
    const catSelect = container.querySelector('#conv-category');
    if (catSelect) {
      Object.keys(this.conversions).forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
        catSelect.appendChild(opt);
      });
      catSelect.addEventListener('change', () => this.updateUnits());
    }

    this.updateUnits();
    container.querySelector('#conv-value')?.addEventListener('input', () => this.convert());
    container.querySelector('#conv-from')?.addEventListener('change', () => this.convert());
    container.querySelector('#conv-to')?.addEventListener('change', () => this.convert());
    container.querySelector('#conv-swap')?.addEventListener('click', () => this.swapUnits());
  },

  updateUnits() {
    const container = document.getElementById('unit-converter');
    if (!container) return;

    const cat = container.querySelector('#conv-category')?.value || 'length';
    const data = this.conversions[cat];
    const fromSel = container.querySelector('#conv-from');
    const toSel = container.querySelector('#conv-to');

    if (fromSel && toSel && data) {
      const buildOptions = (sel, selectedIdx) => {
        sel.innerHTML = data.units.map((u, i) =>
          `<option value="${i}" ${i === selectedIdx ? 'selected' : ''}>${data.labels[i]}</option>`
        ).join('');
      };
      buildOptions(fromSel, 0);
      buildOptions(toSel, 2);
    }
    this.convert();
  },

  convert() {
    const container = document.getElementById('unit-converter');
    if (!container) return;

    const cat = container.querySelector('#conv-category')?.value || 'length';
    const valueStr = container.querySelector('#conv-value')?.value || '';
    const fromIdx = parseInt(container.querySelector('#conv-from')?.value || '0');
    const toIdx = parseInt(container.querySelector('#conv-to')?.value || '2');
    const resultEl = container.querySelector('#conv-result');

    if (!resultEl || valueStr === '') {
      if (resultEl) resultEl.textContent = '—';
      return;
    }

    const value = parseFloat(valueStr);
    if (isNaN(value)) {
      resultEl.textContent = 'Invalid input';
      return;
    }

    const data = this.conversions[cat];
    let result;

    if (cat === 'temperature') {
      result = this.convertTemperature(value, fromIdx, toIdx);
    } else {
      const inBase = value * data.toBase[fromIdx];
      result = inBase / data.toBase[toIdx];
    }

    resultEl.textContent = utils.formatNumber(result) + ' ' + data.units[toIdx];
  },

  convertTemperature(value, fromIdx, toIdx) {
    // 0=C, 1=F, 2=K
    let celsius;
    if (fromIdx === 0) celsius = value;
    else if (fromIdx === 1) celsius = (value - 32) * 5/9;
    else celsius = value - 273.15;

    if (toIdx === 0) return celsius;
    if (toIdx === 1) return celsius * 9/5 + 32;
    return celsius + 273.15;
  },

  swapUnits() {
    const container = document.getElementById('unit-converter');
    if (!container) return;
    const from = container.querySelector('#conv-from');
    const to = container.querySelector('#conv-to');
    if (from && to) {
      [from.value, to.value] = [to.value, from.value];
      this.convert();
    }
  }
};

// =============================================================================
// SCIENTIFIC CALCULATOR
// =============================================================================
const calculator = {
  expression: '',
  value: '0',
  newInput: true,
  history: [],

  init() {
    const container = document.getElementById('calculator');
    if (!container) return;

    container.querySelectorAll('.calc-btn').forEach(btn => {
      btn.addEventListener('click', () => this.handleInput(btn.dataset.val));
    });

    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('calc-panel')?.classList.contains('active')) return;
      const key = e.key;
      const map = {
        '0':'0','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6','7':'7','8':'8','9':'9',
        '.':'.', '+':'+', '-':'-', '*':'*', '/':'/',
        'Enter': '=', '=': '=', 'Escape': 'C', 'Backspace': 'DEL',
        '(': '(', ')': ')', '%': '%'
      };
      if (map[key]) this.handleInput(map[key]);
    });

    this.updateDisplay();
  },

  handleInput(val) {
    const ops = ['+', '-', '*', '/', '%'];

    switch(val) {
      case 'C':
        this.expression = '';
        this.value = '0';
        this.newInput = true;
        break;
      case 'DEL':
        if (this.value.length > 1) {
          this.value = this.value.slice(0, -1);
        } else {
          this.value = '0';
          this.newInput = true;
        }
        break;
      case '=':
        this.calculate();
        break;
      case '.':
        if (this.newInput) {
          this.value = '0.';
          this.newInput = false;
        } else if (!this.value.includes('.')) {
          this.value += '.';
        }
        break;
      case '±':
        this.value = String(-parseFloat(this.value));
        break;
      case 'x²':
        this.value = String(Math.pow(parseFloat(this.value), 2));
        break;
      case 'x³':
        this.value = String(Math.pow(parseFloat(this.value), 3));
        break;
      case '√':
        this.value = String(Math.sqrt(parseFloat(this.value)));
        break;
      case 'sin':
        this.value = String(Math.round(Math.sin(parseFloat(this.value) * Math.PI / 180) * 1e10) / 1e10);
        break;
      case 'cos':
        this.value = String(Math.round(Math.cos(parseFloat(this.value) * Math.PI / 180) * 1e10) / 1e10);
        break;
      case 'tan':
        this.value = String(Math.round(Math.tan(parseFloat(this.value) * Math.PI / 180) * 1e10) / 1e10);
        break;
      case 'log':
        this.value = String(Math.log10(parseFloat(this.value)));
        break;
      case 'ln':
        this.value = String(Math.log(parseFloat(this.value)));
        break;
      case 'π':
        this.value = String(Math.PI);
        this.newInput = false;
        break;
      case 'e':
        this.value = String(Math.E);
        this.newInput = false;
        break;
      case '(':
      case ')':
        if (this.newInput) this.expression += val;
        else { this.expression += this.value + val; this.newInput = true; }
        this.value = val;
        break;
      default:
        if (ops.includes(val)) {
          this.expression += (this.newInput ? '' : this.value) + ' ' + val + ' ';
          this.newInput = true;
          this.value = val;
        } else {
          if (this.newInput) {
            this.value = val;
            this.newInput = false;
          } else {
            this.value = this.value === '0' ? val : this.value + val;
          }
        }
    }
    this.updateDisplay();
  },

  calculate() {
    try {
      const fullExpr = this.expression + this.value;
      if (!fullExpr) return;

      // Safe evaluation
      const sanitized = fullExpr.replace(/[^0-9+\-*/.()% ]/g, '').replace(/%/g, '/100');
      const result = Function('"use strict"; return (' + sanitized + ')')();

      if (!isFinite(result)) {
        this.value = 'Error';
      } else {
        const formatted = parseFloat(result.toFixed(10));
        this.history.push({ expr: fullExpr, result: formatted });
        utils.storage.set('calc_history', this.history.slice(-20));
        this.value = String(formatted);
      }
      this.expression = '';
      this.newInput = true;
    } catch {
      this.value = 'Error';
      this.expression = '';
      this.newInput = true;
    }
    this.updateDisplay();
  },

  updateDisplay() {
    const container = document.getElementById('calculator');
    if (!container) return;
    const valEl = container.querySelector('.calc-value');
    const exprEl = container.querySelector('.calc-expression');
    if (valEl) valEl.textContent = this.value.length > 12 ? parseFloat(this.value).toExponential(6) : this.value;
    if (exprEl) exprEl.textContent = this.expression;
  }
};

// =============================================================================
// GPA CALCULATOR
// =============================================================================
const gpaCalculator = {
  courses: [],

  gradePoints: {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'D-': 0.7,
    'F': 0.0
  },

  init() {
    const container = document.getElementById('gpa-calculator');
    if (!container) return;

    // Load saved courses
    const saved = utils.storage.get('gpa_courses', []);
    this.courses = saved.length > 0 ? saved : [
      { name: 'Math 101', credits: 3, grade: 'A' },
      { name: 'English 201', credits: 3, grade: 'B+' },
      { name: 'Physics 101', credits: 4, grade: 'A-' },
    ];

    this.render();

    container.querySelector('#gpa-add-course')?.addEventListener('click', () => {
      this.courses.push({ name: 'New Course', credits: 3, grade: 'B' });
      this.render();
    });

    container.querySelector('#gpa-clear')?.addEventListener('click', () => {
      this.courses = [];
      this.render();
    });
  },

  render() {
    const container = document.getElementById('gpa-calculator');
    if (!container) return;

    const list = container.querySelector('#gpa-courses');
    if (list) {
      list.innerHTML = this.courses.map((c, i) => `
        <div class="gpa-course-row">
          <input class="form-input" placeholder="Course name" value="${c.name}" data-idx="${i}" data-field="name">
          <select class="form-select" data-idx="${i}" data-field="grade">
            ${Object.keys(this.gradePoints).map(g => `<option ${g === c.grade ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
          <input class="form-input" type="number" min="0.5" max="6" step="0.5" placeholder="Credits" value="${c.credits}" data-idx="${i}" data-field="credits">
          <button class="btn btn--icon" style="background:#fee2e2;color:#ef4444;" data-delete="${i}" title="Remove">✕</button>
        </div>
      `).join('');

      list.querySelectorAll('input, select').forEach(el => {
        el.addEventListener('input', () => {
          const idx = parseInt(el.dataset.idx);
          const field = el.dataset.field;
          this.courses[idx][field] = field === 'credits' ? parseFloat(el.value) : el.value;
          this.updateResult();
        });
      });

      list.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.courses.splice(parseInt(btn.dataset.delete), 1);
          this.render();
        });
      });
    }

    this.updateResult();
  },

  updateResult() {
    const container = document.getElementById('gpa-calculator');
    if (!container) return;

    let totalPoints = 0, totalCredits = 0;

    this.courses.forEach(c => {
      const pts = this.gradePoints[c.grade] ?? 0;
      const cr = parseFloat(c.credits) || 0;
      totalPoints += pts * cr;
      totalCredits += cr;
    });

    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

    const resultEl = container.querySelector('#gpa-result-value');
    const creditsEl = container.querySelector('#gpa-credits-value');
    const letterEl = container.querySelector('#gpa-letter-value');

    if (resultEl) resultEl.textContent = gpa.toFixed(2);
    if (creditsEl) creditsEl.textContent = totalCredits;
    if (letterEl) letterEl.textContent = this.getLetterGrade(gpa);

    utils.storage.set('gpa_courses', this.courses);
  },

  getLetterGrade(gpa) {
    if (gpa >= 3.7) return 'A';
    if (gpa >= 3.3) return 'A-/B+';
    if (gpa >= 3.0) return 'B';
    if (gpa >= 2.7) return 'B-';
    if (gpa >= 2.3) return 'C+';
    if (gpa >= 2.0) return 'C';
    if (gpa >= 1.0) return 'D';
    return 'F';
  }
};

// =============================================================================
// GRADE PERCENTAGE CALCULATOR
// =============================================================================
const gradeCalculator = {
  init() {
    const container = document.getElementById('grade-calculator');
    if (!container) return;

    const inputs = container.querySelectorAll('.grade-input');
    inputs.forEach(input => {
      input.addEventListener('input', () => this.calculate());
    });

    this.calculate();
  },

  calculate() {
    const container = document.getElementById('grade-calculator');
    if (!container) return;

    let totalWeight = 0, totalEarned = 0;
    let valid = true;

    container.querySelectorAll('.grade-row').forEach(row => {
      const scored = parseFloat(row.querySelector('[data-field="scored"]')?.value || '0');
      const total = parseFloat(row.querySelector('[data-field="total"]')?.value || '0');
      const weight = parseFloat(row.querySelector('[data-field="weight"]')?.value || '0');

      if (!isNaN(scored) && !isNaN(total) && !isNaN(weight) && total > 0) {
        const pct = (scored / total) * 100;
        totalEarned += pct * (weight / 100);
        totalWeight += weight;
      }
    });

    const finalGrade = totalWeight > 0 ? (totalEarned / totalWeight) * 100 : 0;

    const resultEl = container.querySelector('#grade-result');
    const letterEl = container.querySelector('#grade-letter');

    if (resultEl) resultEl.textContent = finalGrade.toFixed(1) + '%';
    if (letterEl) letterEl.textContent = this.getLetterGrade(finalGrade);
  },

  getLetterGrade(pct) {
    if (pct >= 93) return 'A';
    if (pct >= 90) return 'A-';
    if (pct >= 87) return 'B+';
    if (pct >= 83) return 'B';
    if (pct >= 80) return 'B-';
    if (pct >= 77) return 'C+';
    if (pct >= 73) return 'C';
    if (pct >= 70) return 'C-';
    if (pct >= 67) return 'D+';
    if (pct >= 60) return 'D';
    return 'F';
  }
};

// =============================================================================
// STUDY TIMER (Pomodoro)
// =============================================================================
const studyTimer = {
  seconds: 25 * 60,
  running: false,
  interval: null,
  mode: 'work',
  sessions: 0,

  modes: {
    work: { label: 'Focus Time', seconds: 25 * 60, color: '#1a237e' },
    short: { label: 'Short Break', seconds: 5 * 60, color: '#10b981' },
    long: { label: 'Long Break', seconds: 15 * 60, color: '#3b82f6' },
  },

  init() {
    const container = document.getElementById('study-timer');
    if (!container) return;

    container.querySelector('#timer-start')?.addEventListener('click', () => this.start());
    container.querySelector('#timer-pause')?.addEventListener('click', () => this.pause());
    container.querySelector('#timer-reset')?.addEventListener('click', () => this.reset());

    container.querySelectorAll('.timer-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        if (mode) {
          this.setMode(mode);
        } else {
          const mins = parseInt(btn.dataset.mins || '25');
          this.setCustomTime(mins * 60);
        }
        container.querySelectorAll('.timer-preset').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    this.updateDisplay();
  },

  setMode(mode) {
    this.pause();
    this.mode = mode;
    this.seconds = this.modes[mode].seconds;
    this.updateDisplay();
  },

  setCustomTime(secs) {
    this.pause();
    this.seconds = secs;
    this.updateDisplay();
  },

  start() {
    if (this.running) return;
    this.running = true;
    this.interval = setInterval(() => this.tick(), 1000);

    const startBtn = document.querySelector('#timer-start');
    if (startBtn) startBtn.textContent = '▶ Running';
  },

  pause() {
    this.running = false;
    clearInterval(this.interval);
    const startBtn = document.querySelector('#timer-start');
    if (startBtn) startBtn.textContent = '▶ Start';
  },

  reset() {
    this.pause();
    this.seconds = this.modes[this.mode].seconds;
    this.updateDisplay();
  },

  tick() {
    if (this.seconds > 0) {
      this.seconds--;
      this.updateDisplay();
    } else {
      this.pause();
      this.sessions++;
      const nextMode = this.mode === 'work' ? (this.sessions % 4 === 0 ? 'long' : 'short') : 'work';
      utils.showToast(`${this.modes[this.mode].label} complete! Starting ${this.modes[nextMode].label}`, 'success');
      this.playNotification();

      setTimeout(() => {
        this.setMode(nextMode);
        this.start();
      }, 2000);
    }
  },

  updateDisplay() {
    const display = document.getElementById('timer-display');
    const modeLabel = document.getElementById('timer-mode');
    if (display) display.textContent = utils.formatTime(this.seconds);
    if (modeLabel) modeLabel.textContent = this.modes[this.mode]?.label || '';
  },

  playNotification() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) {}
  }
};

// =============================================================================
// STOPWATCH
// =============================================================================
const stopwatch = {
  running: false,
  startTime: 0,
  elapsed: 0,
  interval: null,
  laps: [],

  init() {
    const container = document.getElementById('stopwatch');
    if (!container) return;

    container.querySelector('#sw-start')?.addEventListener('click', () => this.toggle());
    container.querySelector('#sw-reset')?.addEventListener('click', () => this.reset());
    container.querySelector('#sw-lap')?.addEventListener('click', () => this.lap());
  },

  toggle() {
    if (this.running) {
      this.pause();
    } else {
      this.start();
    }
  },

  start() {
    this.running = true;
    this.startTime = Date.now() - this.elapsed;
    this.interval = setInterval(() => this.update(), 10);
    const btn = document.querySelector('#sw-start');
    if (btn) btn.textContent = '⏸ Pause';
  },

  pause() {
    this.running = false;
    clearInterval(this.interval);
    const btn = document.querySelector('#sw-start');
    if (btn) btn.textContent = '▶ Start';
  },

  reset() {
    this.pause();
    this.elapsed = 0;
    this.laps = [];
    this.update();
    this.renderLaps();
  },

  lap() {
    if (this.running) {
      this.laps.push(this.elapsed);
      this.renderLaps();
    }
  },

  update() {
    this.elapsed = this.running ? Date.now() - this.startTime : this.elapsed;
    const display = document.getElementById('sw-display');
    if (display) {
      const ms = this.elapsed;
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      const cs = Math.floor((ms % 1000) / 10);
      display.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
    }
  },

  renderLaps() {
    const list = document.getElementById('sw-laps');
    if (!list) return;
    list.innerHTML = this.laps.map((lap, i) => {
      const prev = i > 0 ? this.laps[i-1] : 0;
      const lapTime = lap - prev;
      return `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.875rem;">
        <span>Lap ${i+1}</span>
        <span>+${utils.formatTime(Math.floor(lapTime/1000))}</span>
        <span style="color:var(--color-text-muted)">${utils.formatTime(Math.floor(lap/1000))}</span>
      </div>`;
    }).reverse().join('');
  }
};

// =============================================================================
// EXAM COUNTDOWN
// =============================================================================
const examCountdown = {
  target: null,
  interval: null,

  init() {
    const container = document.getElementById('exam-countdown');
    if (!container) return;

    const saved = utils.storage.get('exam_date');
    const savedName = utils.storage.get('exam_name');

    const dateInput = container.querySelector('#exam-date');
    const nameInput = container.querySelector('#exam-name');

    if (dateInput && saved) dateInput.value = saved;
    if (nameInput && savedName) nameInput.value = savedName;

    container.querySelector('#countdown-set')?.addEventListener('click', () => {
      const date = dateInput?.value;
      const name = nameInput?.value || 'My Exam';
      if (date) {
        this.target = new Date(date);
        utils.storage.set('exam_date', date);
        utils.storage.set('exam_name', name);
        this.startCountdown();
        utils.showToast(`Countdown set for ${name}!`, 'success');
      }
    });

    if (saved) {
      this.target = new Date(saved);
      this.startCountdown();
    }
  },

  startCountdown() {
    clearInterval(this.interval);
    this.update();
    this.interval = setInterval(() => this.update(), 1000);
  },

  update() {
    if (!this.target) return;

    const now = new Date();
    const diff = this.target - now;

    const container = document.getElementById('exam-countdown');
    if (!container) return;

    if (diff <= 0) {
      container.querySelector('#cd-days').textContent = '00';
      container.querySelector('#cd-hours').textContent = '00';
      container.querySelector('#cd-mins').textContent = '00';
      container.querySelector('#cd-secs').textContent = '00';
      clearInterval(this.interval);
      return;
    }

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    const fmt = n => String(n).padStart(2, '0');
    if (container.querySelector('#cd-days')) container.querySelector('#cd-days').textContent = fmt(days);
    if (container.querySelector('#cd-hours')) container.querySelector('#cd-hours').textContent = fmt(hours);
    if (container.querySelector('#cd-mins')) container.querySelector('#cd-mins').textContent = fmt(mins);
    if (container.querySelector('#cd-secs')) container.querySelector('#cd-secs').textContent = fmt(secs);
  }
};

// =============================================================================
// RANDOM MATH PROBLEM GENERATOR
// =============================================================================
const mathProblemGenerator = {
  difficulty: 'medium',
  subject: 'arithmetic',
  score: 0,
  total: 0,
  currentAnswer: null,

  subjects: {
    arithmetic: {
      easy: () => {
        const ops = ['+', '-'];
        const op = ops[Math.floor(Math.random() * ops.length)];
        const a = Math.floor(Math.random() * 20) + 1;
        const b = Math.floor(Math.random() * 20) + 1;
        const [x, y] = op === '-' ? [Math.max(a,b), Math.min(a,b)] : [a, b];
        return { question: `${x} ${op} ${y} = ?`, answer: op === '+' ? x+y : x-y };
      },
      medium: () => {
        const ops = ['+', '-', '×', '÷'];
        const op = ops[Math.floor(Math.random() * ops.length)];
        let a = Math.floor(Math.random() * 50) + 1;
        let b = Math.floor(Math.random() * 12) + 2;
        if (op === '×') { a = Math.floor(Math.random() * 20)+1; b = Math.floor(Math.random() * 12)+2; }
        if (op === '÷') { b = Math.floor(Math.random() * 10)+2; a = b * (Math.floor(Math.random() * 10)+1); }
        const answers = { '+': a+b, '-': Math.abs(a-b), '×': a*b, '÷': a/b };
        return { question: `${a} ${op} ${b} = ?`, answer: answers[op] };
      },
      hard: () => {
        const types = ['square', 'cube', 'percent', 'mixed'];
        const type = types[Math.floor(Math.random() * types.length)];
        if (type === 'square') {
          const n = Math.floor(Math.random() * 15) + 2;
          return { question: `${n}² = ?`, answer: n*n };
        }
        if (type === 'cube') {
          const n = Math.floor(Math.random() * 8) + 2;
          return { question: `${n}³ = ?`, answer: n*n*n };
        }
        if (type === 'percent') {
          const pct = [10,15,20,25,30,50][Math.floor(Math.random()*6)];
          const n = [100,200,400,500,1000][Math.floor(Math.random()*5)];
          return { question: `${pct}% of ${n} = ?`, answer: (pct/100)*n };
        }
        const a = Math.floor(Math.random()*50)+10;
        const b = Math.floor(Math.random()*20)+2;
        const c = Math.floor(Math.random()*10)+1;
        return { question: `(${a} + ${b}) × ${c} = ?`, answer: (a+b)*c };
      }
    },
    algebra: {
      easy: () => {
        const x = Math.floor(Math.random() * 10) + 1;
        const b = Math.floor(Math.random() * 20) + 1;
        const c = x + b;
        return { question: `x + ${b} = ${c}, solve for x`, answer: x };
      },
      medium: () => {
        const x = Math.floor(Math.random() * 10) + 2;
        const a = Math.floor(Math.random() * 5) + 2;
        const b = Math.floor(Math.random() * 10) + 1;
        const c = a*x + b;
        return { question: `${a}x + ${b} = ${c}, solve for x`, answer: x };
      },
      hard: () => {
        const a = Math.floor(Math.random() * 3) + 1;
        const bv = Math.floor(Math.random() * 8) - 4;
        const c = Math.floor(Math.random() * 10) - 5;
        const disc = bv*bv - 4*a*c;
        if (disc < 0) return mathProblemGenerator.subjects.algebra.medium();
        const x1 = (-bv + Math.sqrt(disc)) / (2*a);
        return { question: `${a}x² + ${bv}x + ${c} = 0\n(one solution, round to 2dp)`, answer: parseFloat(x1.toFixed(2)) };
      }
    }
  },

  init() {
    const container = document.getElementById('math-generator');
    if (!container) return;

    container.querySelector('#gen-new')?.addEventListener('click', () => this.generate());
    container.querySelector('#gen-check')?.addEventListener('click', () => this.checkAnswer());
    container.querySelector('#gen-difficulty')?.addEventListener('change', (e) => { this.difficulty = e.target.value; });
    container.querySelector('#gen-subject')?.addEventListener('change', (e) => { this.subject = e.target.value; });
    container.querySelector('#gen-answer')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.checkAnswer();
    });

    this.generate();
  },

  generate() {
    const container = document.getElementById('math-generator');
    if (!container) return;

    const subjectData = this.subjects[this.subject] || this.subjects.arithmetic;
    const diffFn = subjectData[this.difficulty] || subjectData.medium;
    const problem = diffFn();

    this.currentAnswer = problem.answer;

    const questionEl = container.querySelector('#gen-question');
    const feedbackEl = container.querySelector('#gen-feedback');
    const answerInput = container.querySelector('#gen-answer');

    if (questionEl) questionEl.textContent = problem.question;
    if (feedbackEl) {
      feedbackEl.textContent = '';
      feedbackEl.className = 'gen-feedback';
    }
    if (answerInput) {
      answerInput.value = '';
      answerInput.focus();
    }
  },

  checkAnswer() {
    const container = document.getElementById('math-generator');
    if (!container || this.currentAnswer === null) return;

    const answerInput = container.querySelector('#gen-answer');
    const feedbackEl = container.querySelector('#gen-feedback');
    const scoreEl = container.querySelector('#gen-score');

    const userAnswer = parseFloat(answerInput?.value);
    this.total++;

    const correct = Math.abs(userAnswer - this.currentAnswer) < 0.01;

    if (correct) {
      this.score++;
      if (feedbackEl) {
        feedbackEl.textContent = `✅ Correct! The answer is ${this.currentAnswer}`;
        feedbackEl.style.color = 'var(--color-success)';
      }
      utils.showToast('Correct! 🎉', 'success', 1500);
    } else {
      if (feedbackEl) {
        feedbackEl.textContent = `❌ Incorrect. The answer is ${this.currentAnswer}`;
        feedbackEl.style.color = 'var(--color-error)';
      }
    }

    if (scoreEl) scoreEl.textContent = `Score: ${this.score}/${this.total}`;

    setTimeout(() => this.generate(), 1800);
  }
};

// =============================================================================
// TOOLS TABS
// =============================================================================
const toolsTabs = {
  init() {
    document.querySelectorAll('.tools-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const panel = tab.dataset.panel;

        // Update tabs
        document.querySelectorAll('.tools-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // Update panels
        document.querySelectorAll('.tools-panel').forEach(p => {
          p.classList.toggle('active', p.id === panel + '-panel');
        });
      });
    });
  }
};

// =============================================================================
// FAQ ACCORDION
// =============================================================================
const faqAccordion = {
  init() {
    document.querySelectorAll('.faq-question').forEach(question => {
      question.addEventListener('click', () => {
        const item = question.closest('.faq-item');
        const isOpen = item.classList.contains('open');

        // Close all
        document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));

        // Open clicked (toggle)
        if (!isOpen) item.classList.add('open');
      });
    });
  }
};

// =============================================================================
// REVEAL ON SCROLL (Intersection Observer)
// =============================================================================
const revealAnimations = {
  init() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }
};

// =============================================================================
// LANGUAGE DETECTION & GREETING
// =============================================================================
const languageGreeting = {
  greetings: {
    en: 'Welcome to Global Student Hub!',
    ko: '글로벌 스튜던트 허브에 오신 것을 환영합니다!',
    es: '¡Bienvenido a Global Student Hub!',
    zh: '欢迎来到全球学生中心！',
    ja: 'グローバル学生ハブへようこそ！',
    ar: 'مرحباً بك في مركز الطلاب العالمي!',
    hi: 'ग्लोबल स्टूडेंट हब में आपका स्वागत है!',
    fr: 'Bienvenue sur Global Student Hub !',
    de: 'Willkommen beim Global Student Hub!',
    pt: 'Bem-vindo ao Global Student Hub!',
  },

  init() {
    const langSelect = document.getElementById('lang-select');
    if (langSelect) {
      langSelect.addEventListener('change', (e) => {
        this.setLanguage(e.target.value);
      });
    }

    // Detect browser language
    const browserLang = navigator.language?.split('-')[0] || 'en';
    const supported = Object.keys(this.greetings);
    const detected = supported.includes(browserLang) ? browserLang : 'en';

    this.setLanguage(detected);
    if (langSelect) langSelect.value = detected;

    // Show greeting toast after brief delay
    setTimeout(() => {
      if (this.greetings[detected] && detected !== 'en') {
        utils.showToast(this.greetings[detected], 'info', 4000);
      }
    }, 1500);
  },

  setLanguage(lang) {
    document.documentElement.setAttribute('lang', lang);
    utils.storage.set('lang', lang);
  }
};

// =============================================================================
// KEYBOARD SHORTCUTS
// =============================================================================
const keyboardShortcuts = {
  init() {
    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

      // Global shortcuts (work even in inputs)
      if (e.key === 'Escape') {
        document.getElementById('shortcuts-overlay')?.classList.remove('visible');
        document.getElementById('nav-search-results')?.classList.remove('active');
      }

      if (inInput) return;

      // Shortcuts when not in inputs
      if (e.key === '/' || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault();
        const searchInput = document.getElementById('nav-search') || document.getElementById('hero-search');
        searchInput?.focus();
      }

      if (e.key === '?' || (e.ctrlKey && e.key === '/')) {
        e.preventDefault();
        document.getElementById('shortcuts-overlay')?.classList.toggle('visible');
      }

      if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        themeManager.toggle();
      }

      if (e.key === 'Home' && !e.ctrlKey) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      // Number keys for tool tabs
      const tabKeys = { '1': 'converter', '2': 'calculator', '3': 'gpa', '4': 'timer' };
      if (!e.ctrlKey && !e.altKey && tabKeys[e.key]) {
        const tab = document.querySelector(`.tools-tab[data-panel="${tabKeys[e.key]}"]`);
        tab?.click();
      }
    });

    // Shortcuts overlay
    document.getElementById('shortcuts-close')?.addEventListener('click', () => {
      document.getElementById('shortcuts-overlay')?.classList.remove('visible');
    });

    document.getElementById('shortcuts-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.classList.remove('visible');
      }
    });
  }
};

// =============================================================================
// SAVED RESOURCES (Local Storage)
// =============================================================================
const savedResources = {
  init() {
    document.querySelectorAll('[data-save-topic]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const topic = btn.dataset.saveTopic;
        this.toggle(topic, btn);
      });
    });

    // Restore saved states
    const saved = utils.storage.get('saved_topics', []);
    saved.forEach(topic => {
      const btn = document.querySelector(`[data-save-topic="${topic}"]`);
      if (btn) btn.textContent = '★';
    });
  },

  toggle(topic, btn) {
    const saved = utils.storage.get('saved_topics', []);
    const idx = saved.indexOf(topic);

    if (idx === -1) {
      saved.push(topic);
      if (btn) btn.textContent = '★';
      utils.showToast('Resource saved!', 'success', 2000);
    } else {
      saved.splice(idx, 1);
      if (btn) btn.textContent = '☆';
      utils.showToast('Resource removed', 'info', 2000);
    }

    utils.storage.set('saved_topics', saved);
  },

  getAll() {
    return utils.storage.get('saved_topics', []);
  }
};

// =============================================================================
// STATS COUNTER ANIMATION
// =============================================================================
const statsCounter = {
  init() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.animateCounters(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-count]').forEach(el => observer.observe(el));
  },

  animateCounters(container) {
    const counters = container.tagName ? [container] : container.querySelectorAll('[data-count]');
    const els = container.dataset?.count ? [container] : container.querySelectorAll('[data-count]');

    els.forEach(el => {
      const target = parseInt(el.dataset.count);
      const duration = 1500;
      const start = Date.now();

      const update = () => {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target) + (el.dataset.suffix || '');

        if (progress < 1) requestAnimationFrame(update);
      };
      requestAnimationFrame(update);
    });
  }
};

// =============================================================================
// LANGUAGE SELECTOR
// =============================================================================
const languageSelector = {
  init() {
    const select = document.getElementById('lang-select');
    if (!select) return;

    select.addEventListener('change', (e) => {
      const lang = e.target.value;
      utils.storage.set('preferred_lang', lang);
      // In a real app, this would trigger content translation
      utils.showToast(`Language changed to ${select.options[select.selectedIndex].text}`, 'info');
    });
  }
};

// =============================================================================
// RANDOM FACT ROTATOR
// =============================================================================
const factRotator = {
  facts: [
    'The speed of light is 299,792,458 meters per second',
    'There are more possible iterations of a game of chess than there are atoms in the observable universe',
    'Honey never spoils — archaeologists have found 3,000-year-old honey in Egyptian tombs',
    'The human brain processes images 60,000 times faster than text',
    'Water boils at 100°C (212°F) at sea level',
    'The mitochondria is the powerhouse of the cell',
    'π (pi) is an irrational number with infinite non-repeating decimals',
    'DNA contains about 3 billion base pairs in the human genome',
    'The Great Wall of China is approximately 21,196 km long',
    'Shakespeare invented over 1,700 words used in modern English',
  ],
  current: 0,

  init() {
    const container = document.getElementById('rotating-fact');
    if (!container) return;

    this.current = Math.floor(Math.random() * this.facts.length);
    container.textContent = this.facts[this.current];

    setInterval(() => {
      this.current = (this.current + 1) % this.facts.length;
      container.style.opacity = '0';
      setTimeout(() => {
        container.textContent = this.facts[this.current];
        container.style.opacity = '1';
      }, 300);
    }, 6000);
  }
};

// =============================================================================
// MAIN INITIALIZATION
// =============================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Core UI
  themeManager.init();
  navigation.init();
  readingProgress.init();
  scrollTopButton.init();

  // Search
  searchManager.init();

  // Interactive Tools
  toolsTabs.init();
  unitConverter.init();
  calculator.init();
  gpaCalculator.init();
  gradeCalculator.init();
  studyTimer.init();
  stopwatch.init();
  examCountdown.init();
  mathProblemGenerator.init();

  // UI Enhancements
  faqAccordion.init();
  revealAnimations.init();
  statsCounter.init();
  keyboardShortcuts.init();
  languageGreeting.init();
  languageSelector.init();
  savedResources.init();
  factRotator.init();

  // Log init
  console.log('%c🎓 Global Student Hub', 'color: #1a237e; font-size: 1.5rem; font-weight: bold;');
  console.log('%cFree study resources for students worldwide.', 'color: #ff6f00;');
  console.log('%cPress ? or Ctrl+/ to see keyboard shortcuts.', 'color: #6b7280;');
});

// Handle page visibility for timers
document.addEventListener('visibilitychange', () => {
  if (document.hidden && studyTimer.running) {
    // Timer continues running in background
  }
});

// Service Worker registration (for offline support)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
