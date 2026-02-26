// === Firestore Database Helpers ===

const DB = {
  _db() {
    return firebase.firestore();
  },

  _userId() {
    return Auth.currentUser?.uid;
  },

  // === Exercises ===

  async getExercises() {
    const uid = this._userId();
    if (!uid) return [];
    const snap = await this._db()
      .collection('users').doc(uid)
      .collection('exercises')
      .orderBy('name')
      .get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async addExercise(name, category, progression) {
    const uid = this._userId();
    if (!uid) throw new Error('Not signed in');
    const payload = { name, category };
    if (progression) payload.progression = progression;
    const ref = await this._db()
      .collection('users').doc(uid)
      .collection('exercises')
      .add(payload);
    return { id: ref.id, ...payload };
  },

  // === Workouts ===

  async saveWorkout(workout) {
    const uid = this._userId();
    if (!uid) throw new Error('Not signed in');
    const data = {
      date: firebase.firestore.Timestamp.fromDate(new Date(workout.date)),
      exercises: workout.exercises,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    };
    await this._db()
      .collection('users').doc(uid)
      .collection('workouts')
      .add(data);
  },

  // === Routines ===

  async getRoutines() {
    const uid = this._userId();
    if (!uid) return [];
    const snap = await this._db()
      .collection('users').doc(uid)
      .collection('routines')
      .orderBy('name')
      .get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async saveRoutine(name, exercises) {
    const uid = this._userId();
    if (!uid) throw new Error('Not signed in');
    const data = {
      name,
      exercises,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    };
    const ref = await this._db()
      .collection('users').doc(uid)
      .collection('routines')
      .add(data);
    return { id: ref.id, ...data };
  },

  async getWorkouts(exerciseFilter) {
    const uid = this._userId();
    if (!uid) return [];
    let query = this._db()
      .collection('users').doc(uid)
      .collection('workouts')
      .orderBy('date', 'desc')
      .limit(100);

    const snap = await query.get();
    let workouts = snap.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        date: data.date?.toDate() || new Date(),
        exercises: data.exercises || [],
      };
    });

    // Client-side filter by exercise name
    if (exerciseFilter) {
      workouts = workouts.map(w => ({
        ...w,
        exercises: w.exercises.filter(e => e.name === exerciseFilter),
      })).filter(w => w.exercises.length > 0);
    }

    return workouts;
  },
};
