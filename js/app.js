// === Main App Logic ===

const App = {
  unit: 'lbs',
  LBS_TO_KG: 0.453592,
  KG_TO_LBS: 2.20462,

  init() {
    this._initNav();
    this._initCalculators();
    this._initUnitToggle();
    Auth.init();
    Logger.init();

    Auth.onAuthChange((user) => {
      this._updateAuthGates(user);
      if (user) {
        Logger.loadExercises().then(() => {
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

  // === Unit Toggle ===
  _initUnitToggle() {
    document.querySelectorAll('.unit-toggle button').forEach(btn => {
      btn.addEventListener('click', () => {
        const newUnit = btn.dataset.unit;
        if (newUnit === this.unit) return;
        this.unit = newUnit;
        document.querySelectorAll('.unit-toggle button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._updateUnitLabels();
        this._convertInputs(newUnit === 'kg' ? this.LBS_TO_KG : this.KG_TO_LBS);
        if (typeof Logger !== 'undefined' && typeof Logger._refreshProgressionHints === 'function') {
          Logger._refreshProgressionHints();
        }
      });
    });
  },

  _updateUnitLabels() {
    document.querySelectorAll('.unit-label').forEach(el => {
      el.textContent = this.unit;
    });
  },

  _convertInputs(factor) {
    // Convert weight input values
    const weightInputs = [
      document.getElementById('orm-weight'),
      document.getElementById('prog-weight'),
    ];
    weightInputs.forEach(input => {
      if (input.value) {
        const converted = parseFloat(input.value) * factor;
        input.value = Math.round(converted * 10) / 10;
      }
    });

    // Convert set weight inputs
    document.querySelectorAll('.set-weight').forEach(input => {
      if (input.value) {
        const converted = parseFloat(input.value) * factor;
        input.value = Math.round(converted * 10) / 10;
      }
    });

    // Update step for kg (2.5 lbs -> 1 kg, roughly)
    const step = this.unit === 'kg' ? '1' : '2.5';
    document.querySelectorAll('input[step="2.5"], input[step="1"]').forEach(input => {
      input.step = step;
    });

    // Clear any displayed results (they'd be wrong unit now)
    document.getElementById('orm-results').hidden = true;
    document.getElementById('prog-results').hidden = true;
  },

  formatWeight(value) {
    const rounded = Math.round(value * 10) / 10;
    return `${rounded} ${this.unit}`;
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
    document.getElementById('orm-epley').textContent = this.formatWeight(results.epley);
    document.getElementById('orm-brzycki').textContent = this.formatWeight(results.brzycki);
    document.getElementById('orm-average').textContent = this.formatWeight(results.average);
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

    const result = Calculator.getProgression(weight, reps, target, category, this.unit);
    const msgEl = document.getElementById('prog-message');
    msgEl.textContent = result.message;
    msgEl.className = `prog-message ${result.shouldIncrease ? 'increase' : 'maintain'}`;
    document.getElementById('prog-next-weight').textContent = this.formatWeight(result.nextWeight);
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
