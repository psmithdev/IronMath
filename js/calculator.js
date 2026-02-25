// === 1RM Calculator ===

const Calculator = {
  epley(weight, reps) {
    if (reps === 1) return weight;
    return weight * (1 + reps / 30);
  },

  brzycki(weight, reps) {
    if (reps === 1) return weight;
    if (reps >= 37) return Infinity;
    return weight * 36 / (37 - reps);
  },

  estimate1RM(weight, reps) {
    const epley = this.epley(weight, reps);
    const brzycki = this.brzycki(weight, reps);
    const average = (epley + brzycki) / 2;
    return {
      epley: Math.round(epley * 10) / 10,
      brzycki: Math.round(brzycki * 10) / 10,
      average: Math.round(average * 10) / 10,
    };
  },

  // === Progression Calculator ===
  getProgression(currentWeight, repsCompleted, targetTopReps, category, unit) {
    const isKg = unit === 'kg';
    const increment = category === 'lower'
      ? (isKg ? 5 : 10)
      : (isKg ? 2.5 : 5);

    if (repsCompleted >= targetTopReps) {
      const nextWeight = currentWeight + increment;
      return {
        shouldIncrease: true,
        nextWeight,
        message: `You hit ${repsCompleted} reps — add ${increment} ${unit}!`,
      };
    }

    return {
      shouldIncrease: false,
      nextWeight: currentWeight,
      message: `Keep at ${currentWeight} ${unit} until you hit ${targetTopReps} reps.`,
    };
  },
};
