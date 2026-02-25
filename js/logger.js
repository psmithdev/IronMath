// === Workout Logger ===

const Logger = {
  exercises: [],
  sets: [],

  init() {
    document.getElementById('add-exercise-btn').addEventListener('click', () => this.showNewExerciseForm());
    document.getElementById('save-exercise-btn').addEventListener('click', () => this.saveNewExercise());
    document.getElementById('cancel-exercise-btn').addEventListener('click', () => this.hideNewExerciseForm());
    document.getElementById('add-set-btn').addEventListener('click', () => this.addSetRow());
    document.getElementById('save-workout-btn').addEventListener('click', () => this.saveWorkout());
    document.getElementById('history-exercise-select').addEventListener('change', () => this.loadHistory());

    // Set default date to today
    document.getElementById('log-date').valueAsDate = new Date();

    // Add initial set row
    this.addSetRow();
  },

  async loadExercises() {
    try {
      this.exercises = await DB.getExercises();
    } catch (err) {
      console.error('Failed to load exercises:', err);
      this.exercises = [];
    }
    this._populateExerciseSelects();
  },

  _populateExerciseSelects() {
    const selects = [
      document.getElementById('exercise-select'),
      document.getElementById('history-exercise-select'),
    ];

    selects.forEach((select, i) => {
      const current = select.value;
      const defaultOpt = i === 0 ? 'Select exercise...' : 'All Exercises';
      select.innerHTML = `<option value="">${defaultOpt}</option>`;
      this.exercises.forEach(ex => {
        const opt = document.createElement('option');
        opt.value = ex.id;
        opt.textContent = ex.name;
        opt.dataset.name = ex.name;
        select.appendChild(opt);
      });
      if (current) select.value = current;
    });
  },

  showNewExerciseForm() {
    document.getElementById('new-exercise-form').hidden = false;
    document.getElementById('new-exercise-name').focus();
  },

  hideNewExerciseForm() {
    document.getElementById('new-exercise-form').hidden = true;
    document.getElementById('new-exercise-name').value = '';
  },

  async saveNewExercise() {
    const name = document.getElementById('new-exercise-name').value.trim();
    const category = document.getElementById('new-exercise-category').value;
    if (!name) {
      App.toast('Enter an exercise name', 'error');
      return;
    }
    try {
      const exercise = await DB.addExercise(name, category);
      this.exercises.push(exercise);
      this._populateExerciseSelects();
      document.getElementById('exercise-select').value = exercise.id;
      this.hideNewExerciseForm();
      App.toast('Exercise added');
    } catch (err) {
      console.error('Failed to save exercise:', err);
      App.toast('Failed to save exercise', 'error');
    }
  },

  addSetRow() {
    const container = document.getElementById('sets-list');
    const setNum = container.children.length + 1;
    const row = document.createElement('div');
    row.className = 'set-row';
    row.innerHTML = `
      <span class="set-num">${setNum}</span>
      <input type="number" class="set-weight" placeholder="${App.unit}" min="0" step="${App.unit === 'kg' ? '1' : '2.5'}">
      <span class="x-label">x</span>
      <input type="number" class="set-reps" placeholder="reps" min="1" max="100">
      <button class="btn-danger" onclick="Logger.removeSetRow(this)" title="Remove set">&times;</button>
    `;
    container.appendChild(row);
  },

  removeSetRow(btn) {
    const container = document.getElementById('sets-list');
    btn.closest('.set-row').remove();
    // Renumber
    container.querySelectorAll('.set-num').forEach((el, i) => {
      el.textContent = i + 1;
    });
  },

  _getSets() {
    const rows = document.querySelectorAll('#sets-list .set-row');
    const sets = [];
    rows.forEach(row => {
      const weight = parseFloat(row.querySelector('.set-weight').value);
      const reps = parseInt(row.querySelector('.set-reps').value);
      if (weight > 0 && reps > 0) {
        sets.push({ weight, reps });
      }
    });
    return sets;
  },

  async saveWorkout() {
    const date = document.getElementById('log-date').value;
    const exerciseSelect = document.getElementById('exercise-select');
    const exerciseId = exerciseSelect.value;
    const exerciseName = exerciseSelect.selectedOptions[0]?.dataset?.name;
    const sets = this._getSets();

    if (!date) {
      App.toast('Select a date', 'error');
      return;
    }
    if (!exerciseId) {
      App.toast('Select an exercise', 'error');
      return;
    }
    if (sets.length === 0) {
      App.toast('Add at least one set', 'error');
      return;
    }

    try {
      await DB.saveWorkout({
        date,
        exercises: [{
          exerciseId,
          name: exerciseName,
          sets,
        }],
      });
      App.toast('Workout saved!', 'success');
      // Reset sets
      document.getElementById('sets-list').innerHTML = '';
      this.addSetRow();
    } catch (err) {
      console.error('Failed to save workout:', err);
      App.toast('Failed to save workout', 'error');
    }
  },

  async loadHistory() {
    const historyList = document.getElementById('history-list');
    const filterSelect = document.getElementById('history-exercise-select');
    const filterName = filterSelect.selectedOptions[0]?.dataset?.name || '';

    historyList.innerHTML = '<p class="empty-state">Loading...</p>';

    try {
      const workouts = await DB.getWorkouts(filterName);
      if (workouts.length === 0) {
        historyList.innerHTML = '<p class="empty-state">No workouts found.</p>';
        return;
      }

      historyList.innerHTML = '';
      workouts.forEach(w => {
        const dateStr = w.date.toLocaleDateString('en-US', {
          weekday: 'short', month: 'short', day: 'numeric',
        });
        w.exercises.forEach(ex => {
          const entry = document.createElement('div');
          entry.className = 'history-entry';
          entry.innerHTML = `
            <div class="history-entry-header">
              <span class="history-exercise-name">${ex.name}</span>
              <span class="history-date">${dateStr}</span>
            </div>
            <div class="history-sets">
              ${ex.sets.map(s =>
                `<span class="history-set-chip"><span class="weight">${s.weight}</span> <span class="reps">x${s.reps}</span></span>`
              ).join('')}
            </div>
          `;
          historyList.appendChild(entry);
        });
      });
    } catch (err) {
      console.error('Failed to load history:', err);
      historyList.innerHTML = '<p class="empty-state">Failed to load history.</p>';
    }
  },
};
