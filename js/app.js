// === Main App Logic ===

const App = {
  init() {
    this._initNav();
    this._initCalculators();
    Auth.init();
    Logger.init();

    Auth.onAuthChange((user) => {
      this._updateAuthGates(user);
      if (user) {
        Logger.loadExercises().then(() => {
          // Load history if on that tab
          if (document.getElementById('view-history').classList.contains('active')) {
            Logger.loadHistory();
          }
        });
      }
    });

    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(err => {
        console.log('SW registration failed:', err);
      });
    }
  },

  // === Navigation ===
  _initNav() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const viewName = btn.dataset.view;
        this.switchView(viewName);
      });
    });
  },

  switchView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    document.getElementById(`view-${viewName}`).classList.add('active');
    document.querySelector(`.nav-btn[data-view="${viewName}"]`).classList.add('active');

    // Load history when switching to history tab
    if (viewName === 'history' && Auth.currentUser) {
      Logger.loadHistory();
    }
  },

  // === Auth Gates ===
  _updateAuthGates(user) {
    const logGate = document.getElementById('log-auth-gate');
    const logContent = document.getElementById('log-content');
    const historyGate = document.getElementById('history-auth-gate');
    const historyContent = document.getElementById('history-content');

    if (user) {
      logGate.hidden = true;
      logContent.hidden = false;
      historyGate.hidden = true;
      historyContent.hidden = false;
    } else {
      logGate.hidden = false;
      logContent.hidden = true;
      historyGate.hidden = false;
      historyContent.hidden = true;
    }
  },

  // === Calculators ===
  _initCalculators() {
    document.getElementById('calc-orm-btn').addEventListener('click', () => this._calc1RM());
    document.getElementById('calc-prog-btn').addEventListener('click', () => this._calcProgression());
  },

  _calc1RM() {
    const weight = parseFloat(document.getElementById('orm-weight').value);
    const reps = parseInt(document.getElementById('orm-reps').value);

    if (!weight || weight <= 0 || !reps || reps < 1) {
      this.toast('Enter valid weight and reps', 'error');
      return;
    }

    const results = Calculator.estimate1RM(weight, reps);
    document.getElementById('orm-epley').textContent = `${results.epley} lbs`;
    document.getElementById('orm-brzycki').textContent = `${results.brzycki} lbs`;
    document.getElementById('orm-average').textContent = `${results.average} lbs`;
    document.getElementById('orm-results').hidden = false;
  },

  _calcProgression() {
    const weight = parseFloat(document.getElementById('prog-weight').value);
    const reps = parseInt(document.getElementById('prog-reps').value);
    const target = parseInt(document.getElementById('prog-target').value);
    const category = document.getElementById('prog-category').value;

    if (!weight || weight <= 0 || !reps || reps < 1 || !target || target < 1) {
      this.toast('Fill in all fields', 'error');
      return;
    }

    const result = Calculator.getProgression(weight, reps, target, category);
    const msgEl = document.getElementById('prog-message');
    msgEl.textContent = result.message;
    msgEl.className = `prog-message ${result.shouldIncrease ? 'increase' : 'maintain'}`;
    document.getElementById('prog-next-weight').textContent = `${result.nextWeight} lbs`;
    document.getElementById('prog-results').hidden = false;
  },

  // === Toast ===
  toast(message, type = 'success') {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = `toast ${type}`;

    // Trigger reflow for animation restart
    toast.offsetHeight;
    toast.classList.add('show');

    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  },
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
