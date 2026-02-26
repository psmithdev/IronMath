// === Workout Logger ===

const Logger = {
  exercises: [],
  routines: [],
  _exerciseBlockSeed: 0,
  _restInterval: null,
  _restRemaining: 120,

  init() {
    document.getElementById('save-exercise-btn').addEventListener('click', () => this.saveNewExercise());
    document.getElementById('cancel-exercise-btn').addEventListener('click', () => this.hideNewExerciseForm());
    document.getElementById('add-workout-exercise-btn').addEventListener('click', () => this.addExerciseBlock());
    document.getElementById('save-workout-btn').addEventListener('click', () => this.saveWorkout());
    document.getElementById('save-routine-btn').addEventListener('click', () => this.saveCurrentAsRoutine());
    document.getElementById('load-routine-btn').addEventListener('click', () => this.loadSelectedRoutine());
    document.getElementById('history-exercise-select').addEventListener('change', () => this.loadHistory());

    document.getElementById('log-date').valueAsDate = new Date();

    this._initRestTimer();
    this.addExerciseBlock();
  },

  async loadExercises() {
    try {
      this.exercises = await DB.getExercises();
    } catch (err) {
      console.error('Failed to load exercises:', err);
      this.exercises = [];
    }

    this._populateHistoryExerciseSelect();
    this._syncExerciseBlockSelects();

    try {
      this.routines = await DB.getRoutines();
    } catch (err) {
      console.error('Failed to load routines:', err);
      this.routines = [];
    }
    this._populateRoutineSelect();
  },

  _populateHistoryExerciseSelect() {
    const select = document.getElementById('history-exercise-select');
    const current = select.value;
    select.innerHTML = '<option value="">All Exercises</option>';
    this.exercises.forEach(ex => {
      const opt = document.createElement('option');
      opt.value = ex.id;
      opt.textContent = ex.name;
      opt.dataset.name = ex.name;
      select.appendChild(opt);
    });
    if (current) select.value = current;
  },

  _populateRoutineSelect() {
    const select = document.getElementById('routine-select');
    const current = select.value;
    select.innerHTML = '<option value="">Select routine...</option>';

    this.routines.forEach(routine => {
      const opt = document.createElement('option');
      opt.value = routine.id;
      opt.textContent = routine.name;
      select.appendChild(opt);
    });

    if (current) select.value = current;
  },

  _exerciseOptionMarkup(selectedId) {
    const options = ['<option value="">Select exercise...</option>'];
    this.exercises.forEach(ex => {
      const selected = ex.id === selectedId ? ' selected' : '';
      options.push(`<option value="${ex.id}" data-name="${this._escapeHtml(ex.name)}"${selected}>${this._escapeHtml(ex.name)}</option>`);
    });
    return options.join('');
  },

  _syncExerciseBlockSelects() {
    document.querySelectorAll('.exercise-select-block').forEach(select => {
      const current = select.value;
      select.innerHTML = this._exerciseOptionMarkup(current);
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
      this.exercises.sort((a, b) => a.name.localeCompare(b.name));
      this._populateHistoryExerciseSelect();
      this._syncExerciseBlockSelects();
      this.hideNewExerciseForm();
      App.toast('Exercise added');
    } catch (err) {
      console.error('Failed to save exercise:', err);
      App.toast('Failed to save exercise', 'error');
    }
  },

  addExerciseBlock(prefill = null) {
    const container = document.getElementById('workout-exercises');
    const blockId = `exercise-block-${++this._exerciseBlockSeed}`;
    const selectedExerciseId = prefill?.exerciseId || '';

    const block = document.createElement('div');
    block.className = 'exercise-block sub-card';
    block.dataset.blockId = blockId;
    block.innerHTML = `
      <div class="exercise-block-header">
        <h3>Exercise</h3>
        <button class="btn-danger" onclick="Logger.removeExerciseBlock(this)" title="Remove exercise">&times;</button>
      </div>
      <div class="form-group">
        <div class="input-row">
          <select class="exercise-select-block">${this._exerciseOptionMarkup(selectedExerciseId)}</select>
          <button class="btn btn-sm" onclick="Logger.showNewExerciseForm()" type="button" title="Add new exercise">+</button>
        </div>
      </div>
      <div class="sets-container-block">
        <h4>Sets</h4>
        <div class="sets-list"></div>
        <button class="btn btn-full btn-outline" onclick="Logger.addSetRow(this)" type="button">+ Add Set</button>
      </div>
    `;

    container.appendChild(block);

    const setsList = block.querySelector('.sets-list');
    const templateSets = prefill?.sets?.length ? prefill.sets : [{}];
    templateSets.forEach(set => this._appendSetRow(setsList, set));

    this._refreshExerciseBlockHeadings();
  },

  removeExerciseBlock(btn) {
    const container = document.getElementById('workout-exercises');
    if (container.children.length <= 1) {
      App.toast('Workout needs at least one exercise', 'error');
      return;
    }

    btn.closest('.exercise-block').remove();
    this._refreshExerciseBlockHeadings();
  },

  _refreshExerciseBlockHeadings() {
    document.querySelectorAll('.exercise-block').forEach((block, index) => {
      const title = block.querySelector('h3');
      if (title) title.textContent = `Exercise ${index + 1}`;
      this._renumberSetRows(block.querySelector('.sets-list'));
    });
  },

  addSetRow(btn) {
    const block = btn.closest('.exercise-block');
    const setsList = block.querySelector('.sets-list');
    this._appendSetRow(setsList, {});
    this._renumberSetRows(setsList);
  },

  _appendSetRow(setsList, preset) {
    const row = document.createElement('div');
    row.className = 'set-row';
    row.innerHTML = `
      <span class="set-num"></span>
      <input type="number" class="set-weight" placeholder="${App.unit}" min="0" step="${App.unit === 'kg' ? '1' : '2.5'}">
      <span class="x-label">x</span>
      <input type="number" class="set-reps" placeholder="reps" min="1" max="100">
      <button class="btn-set-done" type="button" onclick="Logger.completeSetRow(this)" title="Complete set">&#10003;</button>
      <button class="btn-danger" type="button" onclick="Logger.removeSetRow(this)" title="Remove set">&times;</button>
    `;

    setsList.appendChild(row);

    const weightInput = row.querySelector('.set-weight');
    const repsInput = row.querySelector('.set-reps');

    if (Number.isFinite(preset.weight) && preset.weight > 0) {
      weightInput.value = preset.weight;
    }
    if (Number.isFinite(preset.reps) && preset.reps > 0) {
      repsInput.value = preset.reps;
    }
  },

  removeSetRow(btn) {
    const setsList = btn.closest('.sets-list');
    if (setsList.children.length <= 1) {
      App.toast('Exercise needs at least one set row', 'error');
      return;
    }

    btn.closest('.set-row').remove();
    this._renumberSetRows(setsList);
  },

  completeSetRow(btn) {
    const row = btn.closest('.set-row');
    row.classList.toggle('completed');

    if (document.getElementById('rest-auto-start').checked) {
      this.startRestTimer();
    }
  },

  _renumberSetRows(setsList) {
    if (!setsList) return;
    setsList.querySelectorAll('.set-num').forEach((el, index) => {
      el.textContent = index + 1;
    });
  },

  _collectWorkoutExercises() {
    const blocks = document.querySelectorAll('.exercise-block');
    const exercises = [];

    blocks.forEach(block => {
      const select = block.querySelector('.exercise-select-block');
      const exerciseId = select.value;
      const exerciseName = select.selectedOptions[0]?.dataset?.name || '';
      if (!exerciseId) return;

      const sets = [];
      block.querySelectorAll('.set-row').forEach(row => {
        const weight = parseFloat(row.querySelector('.set-weight').value);
        const reps = parseInt(row.querySelector('.set-reps').value, 10);
        if (weight > 0 && reps > 0) {
          sets.push({ weight, reps });
        }
      });

      if (sets.length > 0) {
        exercises.push({
          exerciseId,
          name: exerciseName,
          sets,
        });
      }
    });

    return exercises;
  },

  _collectRoutineExercises() {
    const blocks = document.querySelectorAll('.exercise-block');
    const exercises = [];

    blocks.forEach(block => {
      const select = block.querySelector('.exercise-select-block');
      const exerciseId = select.value;
      const exerciseName = select.selectedOptions[0]?.dataset?.name || '';
      if (!exerciseId) return;

      const sets = [];
      block.querySelectorAll('.set-row').forEach(row => {
        const weight = parseFloat(row.querySelector('.set-weight').value);
        const reps = parseInt(row.querySelector('.set-reps').value, 10);
        if (weight > 0 || reps > 0) {
          sets.push({
            weight: Number.isFinite(weight) && weight > 0 ? weight : null,
            reps: Number.isFinite(reps) && reps > 0 ? reps : null,
          });
        }
      });

      if (sets.length === 0) {
        sets.push({ weight: null, reps: null });
      }

      exercises.push({
        exerciseId,
        name: exerciseName,
        sets,
      });
    });

    return exercises;
  },

  async saveWorkout() {
    const date = document.getElementById('log-date').value;
    const exercises = this._collectWorkoutExercises();

    if (!date) {
      App.toast('Select a date', 'error');
      return;
    }
    if (exercises.length === 0) {
      App.toast('Add at least one exercise with one set', 'error');
      return;
    }

    try {
      await DB.saveWorkout({ date, exercises });
      App.toast('Workout saved!', 'success');
      this._resetWorkoutBuilder();
    } catch (err) {
      console.error('Failed to save workout:', err);
      App.toast('Failed to save workout', 'error');
    }
  },

  async saveCurrentAsRoutine() {
    const exercises = this._collectRoutineExercises();
    if (exercises.length === 0) {
      App.toast('Add at least one exercise first', 'error');
      return;
    }

    const name = window.prompt('Routine name');
    if (!name) return;

    try {
      await DB.saveRoutine(name.trim(), exercises);
      this.routines = await DB.getRoutines();
      this._populateRoutineSelect();
      App.toast('Routine saved', 'success');
    } catch (err) {
      console.error('Failed to save routine:', err);
      App.toast('Failed to save routine', 'error');
    }
  },

  loadSelectedRoutine() {
    const routineId = document.getElementById('routine-select').value;
    if (!routineId) {
      App.toast('Select a routine first', 'error');
      return;
    }

    const routine = this.routines.find(r => r.id === routineId);
    if (!routine) {
      App.toast('Routine not found', 'error');
      return;
    }

    const container = document.getElementById('workout-exercises');
    container.innerHTML = '';

    (routine.exercises || []).forEach(ex => {
      const sets = (ex.sets || []).map(set => ({
        weight: Number.isFinite(set.weight) ? set.weight : null,
        reps: Number.isFinite(set.reps) ? set.reps : null,
      }));

      this.addExerciseBlock({
        exerciseId: ex.exerciseId,
        sets: sets.length ? sets : [{}],
      });
    });

    if (container.children.length === 0) {
      this.addExerciseBlock();
    }

    App.toast('Routine loaded', 'success');
  },

  _resetWorkoutBuilder() {
    const container = document.getElementById('workout-exercises');
    container.innerHTML = '';
    this.addExerciseBlock();
  },

  _initRestTimer() {
    const restSecondsInput = document.getElementById('rest-seconds');
    document.getElementById('rest-start-btn').addEventListener('click', () => this.startRestTimer());
    document.getElementById('rest-stop-btn').addEventListener('click', () => this.stopRestTimer());
    document.getElementById('rest-reset-btn').addEventListener('click', () => this.resetRestTimer());

    restSecondsInput.addEventListener('change', () => {
      this.resetRestTimer();
    });

    this.resetRestTimer();
  },

  _getRestDurationSeconds() {
    const raw = parseInt(document.getElementById('rest-seconds').value, 10);
    if (!Number.isFinite(raw) || raw < 5) return 120;
    return Math.min(raw, 1200);
  },

  _formatTimer(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  },

  _renderRestDisplay() {
    document.getElementById('rest-display').textContent = this._formatTimer(this._restRemaining);
  },

  startRestTimer() {
    this.stopRestTimer();

    if (this._restRemaining <= 0) {
      this._restRemaining = this._getRestDurationSeconds();
    }

    this._renderRestDisplay();

    this._restInterval = setInterval(() => {
      this._restRemaining -= 1;
      if (this._restRemaining <= 0) {
        this._restRemaining = 0;
        this._renderRestDisplay();
        this.stopRestTimer();
        App.toast('Rest complete', 'success');
        return;
      }
      this._renderRestDisplay();
    }, 1000);
  },

  stopRestTimer() {
    if (this._restInterval) {
      clearInterval(this._restInterval);
      this._restInterval = null;
    }
  },

  resetRestTimer() {
    this.stopRestTimer();
    this._restRemaining = this._getRestDurationSeconds();
    this._renderRestDisplay();
  },

  async loadHistory() {
    const historyList = document.getElementById('history-list');
    const filterSelect = document.getElementById('history-exercise-select');
    const filterName = filterSelect.selectedOptions[0]?.dataset?.name || '';

    historyList.innerHTML = '<p class="empty-state">Loading...</p>';

    try {
      const workouts = await DB.getWorkouts(filterName);
      this._renderHistoryCharts(workouts, filterName);

      if (workouts.length === 0) {
        historyList.innerHTML = '<p class="empty-state">No workouts found.</p>';
        return;
      }

      historyList.innerHTML = '';
      workouts.forEach(workout => {
        const dateStr = workout.date.toLocaleDateString('en-US', {
          weekday: 'short', month: 'short', day: 'numeric',
        });

        workout.exercises.forEach(exercise => {
          const entry = document.createElement('div');
          entry.className = 'history-entry';
          entry.innerHTML = `
            <div class="history-entry-header">
              <span class="history-exercise-name">${this._escapeHtml(exercise.name || 'Exercise')}</span>
              <span class="history-date">${dateStr}</span>
            </div>
            <div class="history-sets">
              ${(exercise.sets || []).map(set =>
                `<span class="history-set-chip"><span class="weight">${set.weight}</span> <span class="reps">x${set.reps}</span></span>`
              ).join('')}
            </div>
          `;
          historyList.appendChild(entry);
        });
      });
    } catch (err) {
      console.error('Failed to load history:', err);
      historyList.innerHTML = '<p class="empty-state">Failed to load history.</p>';
      this._renderHistoryCharts([], filterName);
    }
  },

  _renderHistoryCharts(workouts, filterName) {
    const volumeCanvas = document.getElementById('volume-chart');
    const e1rmCanvas = document.getElementById('e1rm-chart');
    const e1rmEmpty = document.getElementById('e1rm-empty');

    const volumeByDate = {};
    const e1rmByDate = {};

    const sortedWorkouts = [...workouts].sort((a, b) => a.date - b.date);

    sortedWorkouts.forEach(workout => {
      const dateKey = workout.date.toISOString().slice(0, 10);

      (workout.exercises || []).forEach(exercise => {
        (exercise.sets || []).forEach(set => {
          if (!(set.weight > 0 && set.reps > 0)) return;

          const setVolume = set.weight * set.reps;
          volumeByDate[dateKey] = (volumeByDate[dateKey] || 0) + setVolume;

          if (filterName) {
            const estimate = Calculator.estimate1RM(set.weight, set.reps).average;
            e1rmByDate[dateKey] = Math.max(e1rmByDate[dateKey] || 0, estimate);
          }
        });
      });
    });

    const volumeDates = Object.keys(volumeByDate).sort();
    const volumeValues = volumeDates.map(d => volumeByDate[d]);
    this._drawLineChart(volumeCanvas, volumeDates, volumeValues, '#e8a84c', `Vol (${App.unit}*reps)`);

    if (!filterName) {
      this._clearCanvas(e1rmCanvas);
      e1rmEmpty.classList.remove('hidden');
      e1rmEmpty.textContent = 'Select an exercise to view e1RM trend.';
      return;
    }

    const e1rmDates = Object.keys(e1rmByDate).sort();
    const e1rmValues = e1rmDates.map(d => e1rmByDate[d]);

    if (e1rmValues.length === 0) {
      this._clearCanvas(e1rmCanvas);
      e1rmEmpty.classList.remove('hidden');
      e1rmEmpty.textContent = 'No valid sets for selected exercise yet.';
      return;
    }

    e1rmEmpty.classList.add('hidden');
    this._drawLineChart(e1rmCanvas, e1rmDates, e1rmValues, '#8bc68b', `e1RM (${App.unit})`);
  },

  _clearCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  },

  _drawLineChart(canvas, labels, values, color, metricLabel) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const padding = 28;

    ctx.clearRect(0, 0, width, height);

    if (!values.length) {
      ctx.fillStyle = '#a8a090';
      ctx.font = '12px DM Mono';
      ctx.fillText('No data yet', padding, height / 2);
      return;
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(max - min, 1);

    ctx.strokeStyle = 'rgba(232, 224, 208, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    ctx.fillStyle = '#a8a090';
    ctx.font = '10px DM Mono';
    ctx.fillText(metricLabel, padding, 12);
    ctx.fillText(max.toFixed(1), 2, padding + 4);
    ctx.fillText(min.toFixed(1), 2, height - padding);

    const pointGap = values.length > 1 ? (width - (padding * 2)) / (values.length - 1) : 0;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    values.forEach((value, index) => {
      const x = padding + (index * pointGap);
      const y = height - padding - (((value - min) / range) * (height - (padding * 2)));
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    ctx.fillStyle = color;
    values.forEach((value, index) => {
      const x = padding + (index * pointGap);
      const y = height - padding - (((value - min) / range) * (height - (padding * 2)));
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#a8a090';
    ctx.font = '10px DM Mono';
    const firstLabel = labels[0]?.slice(5) || '';
    const lastLabel = labels[labels.length - 1]?.slice(5) || '';
    ctx.fillText(firstLabel, padding, height - 8);
    if (labels.length > 1) {
      const textWidth = ctx.measureText(lastLabel).width;
      ctx.fillText(lastLabel, width - padding - textWidth, height - 8);
    }
  },

  _escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },
};
