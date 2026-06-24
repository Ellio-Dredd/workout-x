import React, { useState, useEffect, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  Dumbbell,
  Check,
  Calendar,
  Activity,
  Flame,
  Droplet,
  Moon,
  Trophy,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Info,
  Apple,
  Clock,
  Play,
  Pause,
  X,
  Trash2,
  Heart,
  TrendingDown,
  Scale
} from 'lucide-react';

// --- TYPES ---
interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  type: 'strength' | 'abs';
  notes: string;
}

interface DayPlan {
  name: string;
  title: string;
  subtitle: string;
  exercises: Exercise[];
}

interface SetLog {
  completed: boolean;
  weight: number;
  reps: number;
}

interface ActiveWorkoutState {
  dayIndex: number;
  loggedSets: {
    [exerciseId: string]: {
      [setIndex: number]: SetLog;
    };
  };
}

interface WorkoutHistoryEntry {
  id: string;
  date: string;
  dayIndex: number;
  dayName: string;
  dayTitle: string;
  completedSets: number;
  totalSets: number;
  weightAverage: number;
  loggedSets?: {
    [exerciseId: string]: {
      [setIndex: number]: SetLog;
    };
  };
}

interface WeightLog {
  id: string;
  date: string;
  weight: number;
}

interface UserProfile {
  weightKg: number;
  heightCm: number;
  age: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active';
  targetCalDeficit: number;
}

interface DailyHabits {
  date: string;
  waterCups: number;
  sleepHours: number;
  cardioCompleted: boolean;
  calorieDeficitMet: boolean;
  proteinMet: boolean;
}

// --- CONSTANTS ---
const WORKOUT_PLAN: DayPlan[] = [
  {
    name: "Day 1",
    title: "Full Body A",
    subtitle: "Squats, Bench & Row Foundation",
    exercises: [
      { id: "d1_squats", name: "Barbell Squats", sets: 3, reps: "8-12 reps", type: "strength", notes: "Focus on depth, brace core, push through heels." },
      { id: "d1_bench", name: "Dumbbell Bench Press", sets: 3, reps: "8-12 reps", type: "strength", notes: "Keep elbows at 45 degrees, squeeze chest at top." },
      { id: "d1_rows", name: "Bent-Over Dumbbell Rows", sets: 3, reps: "8-12 reps", type: "strength", notes: "Pull with your elbows, keep back flat, engage lats." },
      { id: "d1_ohp", name: "Overhead Dumbbell Press", sets: 3, reps: "8-12 reps", type: "strength", notes: "Brace core tight, press straight up, don't arch lower back." },
      { id: "d1_plank", name: "Plank", sets: 3, reps: "30-60s hold", type: "abs", notes: "Squeeze glutes and abs, keep neck neutral, breathe." },
      { id: "d1_leg_raises", name: "Leg Raises (Lying/Hanging)", sets: 3, reps: "15-20 reps", type: "abs", notes: "Control descent, engage lower abs, avoid swinging." }
    ]
  },
  {
    name: "Day 2",
    title: "Full Body B",
    subtitle: "RDLs, Pull-ups & Core Rotation",
    exercises: [
      { id: "d2_rdl", name: "Romanian Deadlifts", sets: 3, reps: "8-12 reps", type: "strength", notes: "Hinge at hips, keep spine neutral, stretch hamstrings." },
      { id: "d2_pullups", name: "Pull-ups (or Lat Pulldowns)", sets: 3, reps: "AMRAP / 8-12", type: "strength", notes: "Full range, squeeze scapulae at the top, control descent." },
      { id: "d2_incline", name: "Incline Dumbbell Press", sets: 3, reps: "8-12 reps", type: "strength", notes: "30-degree incline, stretch chest, press with control." },
      { id: "d2_lunges", name: "Dumbbell Lunges (Alt. Legs)", sets: 3, reps: "10-12 reps/leg", type: "strength", notes: "Keep torso upright, track front knee with toes." },
      { id: "d2_twists", name: "Russian Twists", sets: 3, reps: "20-30 twists", type: "abs", notes: "Slow and controlled rotations, tap ground on each side." },
      { id: "d2_crunches", name: "Crunches", sets: 3, reps: "15-20 reps", type: "abs", notes: "Lift shoulder blades off floor, contract abs, exhale up." }
    ]
  },
  {
    name: "Day 3",
    title: "Full Body C",
    subtitle: "Goblet Squats, Push-ups & Back Flyes",
    exercises: [
      { id: "d3_goblet", name: "Goblet Squats", sets: 3, reps: "10-15 reps", type: "strength", notes: "Hold dumbbell high at chest, keep chest proud, knees out." },
      { id: "d3_pushups", name: "Push-ups", sets: 3, reps: "AMRAP", type: "strength", notes: "Plank position, elbows tucked at 45 degrees, chest to floor." },
      { id: "d3_face_pulls", name: "Face Pulls (Cable/Band)", sets: 3, reps: "12-15 reps", type: "strength", notes: "Pull towards nose/eyes, thumbs point backward, hold squeeze." },
      { id: "d3_bicep_curls", name: "Dumbbell Bicep Curls", sets: 3, reps: "10-15 reps", type: "strength", notes: "Keep elbows pinned, rotate palms up at top, no swinging." },
      { id: "d3_tricep_ext", name: "Overhead DB Triceps Extensions", sets: 3, reps: "10-15 reps", type: "strength", notes: "Keep elbows close to ears, press weight straight up." },
      { id: "d3_bicycle", name: "Bicycle Crunches", sets: 3, reps: "20-30 reps", type: "abs", notes: "Opposite elbow to knee, kick other leg out straight." },
      { id: "d3_bird_dog", name: "Bird-Dog", sets: 3, reps: "10-12 reps/side", type: "abs", notes: "Extend opposite arm & leg, hold core steady, do not arch." }
    ]
  }
];

const FALLBACK_TEMPLATES: { [exerciseId: string]: { weight: number; reps: number } } = {
  // Day 1
  d1_squats: { weight: 60, reps: 10 },
  d1_bench: { weight: 22.5, reps: 10 },
  d1_rows: { weight: 20, reps: 10 },
  d1_ohp: { weight: 15, reps: 10 },
  d1_plank: { weight: 0, reps: 45 },
  d1_leg_raises: { weight: 0, reps: 15 },
  // Day 2
  d2_rdl: { weight: 65, reps: 10 },
  d2_pullups: { weight: 0, reps: 8 },
  d2_incline: { weight: 20, reps: 10 },
  d2_lunges: { weight: 15, reps: 10 },
  d2_twists: { weight: 0, reps: 24 },
  d2_crunches: { weight: 0, reps: 15 },
  // Day 3
  d3_goblet: { weight: 24, reps: 12 },
  d3_pushups: { weight: 0, reps: 15 },
  d3_face_pulls: { weight: 17.5, reps: 12 },
  d3_bicep_curls: { weight: 12.5, reps: 12 },
  d3_tricep_ext: { weight: 12.5, reps: 12 },
  d3_bicycle: { weight: 0, reps: 24 },
  d3_bird_dog: { weight: 0, reps: 10 }
};

const INITIAL_WEIGHT_LOGS: WeightLog[] = [
  { id: "w1", date: "06/10", weight: 73.5 },
  { id: "w2", date: "06/13", weight: 73.3 },
  { id: "w3", date: "06/16", weight: 73.2 },
  { id: "w4", date: "06/19", weight: 72.9 },
  { id: "w5", date: "06/22", weight: 72.8 },
  { id: "w6", date: "06/24", weight: 72.6 }
];

export default function App() {
  // --- STATE ---
  const [activeTab, setActiveTab] = useState<'workout' | 'lifestyle' | 'stats'>('workout');
  const [currentDayIndex, setCurrentDayIndex] = useState<number>(0);
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null);

  // Active Workout Log State
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutState>(() => {
    const saved = localStorage.getItem('aura_active_workout');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return { dayIndex: 0, loggedSets: {} };
  });

  // History logs
  const [history, setHistory] = useState<WorkoutHistoryEntry[]>(() => {
    const saved = localStorage.getItem('aura_workout_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Weight logs (Aesthetic fat-loss trend)
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>(() => {
    const saved = localStorage.getItem('aura_weight_logs');
    return saved ? JSON.parse(saved) : INITIAL_WEIGHT_LOGS;
  });

  // User Profile
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('aura_profile');
    return saved ? JSON.parse(saved) : {
      weightKg: 73,
      heightCm: 183, // 6ft
      age: 24,
      activityLevel: 'moderate',
      targetCalDeficit: 400
    };
  });

  // Daily Habits for Today
  const getTodayString = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [habits, setHabits] = useState<DailyHabits>(() => {
    const today = getTodayString();
    const saved = localStorage.getItem(`aura_habits_${today}`);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      date: today,
      waterCups: 0,
      sleepHours: 8,
      cardioCompleted: false,
      calorieDeficitMet: false,
      proteinMet: false
    };
  });

  // Weight input field state
  const [newWeightInput, setNewWeightInput] = useState<string>('');

  // Floating Rest Timer State
  const [restDuration, setRestDuration] = useState<number>(60); // default 60s
  const [timerTimeLeft, setTimerTimeLeft] = useState<number>(0);
  const [timerIsRunning, setTimerIsRunning] = useState<boolean>(false);
  const [timerAutoStart, setTimerAutoStart] = useState<boolean>(true);
  const [timerProgress, setTimerProgress] = useState<number>(100);
  const timerIntervalRef = useRef<number | null>(null);

  // Custom Keyboard Overlay state
  const [activeInputCell, setActiveInputCell] = useState<{ exerciseId: string; setIndex: number; field: 'weight' | 'reps' } | null>(null);
  const [keypadValue, setKeypadValue] = useState<string>('');

  const getLastWorkoutSet = (exerciseId: string, setIndex: number) => {
    // 1. Look in history
    const lastLogForDay = history.find(h => h.dayName === selectedDayPlan.name && h.loggedSets);
    if (lastLogForDay && lastLogForDay.loggedSets && lastLogForDay.loggedSets[exerciseId]) {
      const set = lastLogForDay.loggedSets[exerciseId][setIndex];
      if (set) return { weight: set.weight, reps: set.reps };
    }
    // 2. Return fallback templates
    return FALLBACK_TEMPLATES[exerciseId] || { weight: 0, reps: 10 };
  };

  // Visual Viewport tracking for mobile keyboards
  const [viewportBottom, setViewportBottom] = useState<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;

    const handleResize = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      // Calculate keyboard height overlay
      const offset = window.innerHeight - vv.height - vv.offsetTop;
      setViewportBottom(Math.max(0, offset));
    };

    window.visualViewport.addEventListener('resize', handleResize);
    window.visualViewport.addEventListener('scroll', handleResize);
    
    // Initial run
    handleResize();

    return () => {
      window.visualViewport?.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('scroll', handleResize);
    };
  }, []);

  const openKeypad = (exerciseId: string, setIndex: number, field: 'weight' | 'reps') => {
    setActiveInputCell({ exerciseId, setIndex, field });
    const currentVal = activeWorkout.loggedSets[exerciseId]?.[setIndex]?.[field];
    if (currentVal !== undefined && currentVal > 0) {
      setKeypadValue(String(currentVal));
    } else {
      setKeypadValue('');
    }
  };

  const closeKeypad = () => {
    setActiveInputCell(null);
    setKeypadValue('');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const adjustFocusedValue = (increment: number) => {
    if (!activeInputCell) return;
    const { exerciseId, setIndex, field } = activeInputCell;

    setKeypadValue((prev) => {
      const current = parseFloat(prev) || 0;
      const next = Math.max(0, current + increment);
      
      // Update background workout state
      handleUpdateSetLog(exerciseId, setIndex, field, next);
      
      return String(next);
    });
  };

  const applyLastWorkoutValue = () => {
    if (!activeInputCell) return;
    const { exerciseId, setIndex, field } = activeInputCell;
    const lastVal = getLastWorkoutSet(exerciseId, setIndex);
    const val = lastVal[field];

    setKeypadValue(String(val));
    handleUpdateSetLog(exerciseId, setIndex, field, val);
  };

  const advanceFocus = (exerciseId: string, setIndex: number, field: 'weight' | 'reps') => {
    const currentEx = selectedDayPlan.exercises.find(ex => ex.id === exerciseId);
    if (!currentEx) return;

    if (field === 'weight') {
      // Move to reps of the same set
      const nextId = `input-${exerciseId}-${setIndex}-reps`;
      const nextEl = document.getElementById(nextId);
      if (nextEl) {
        nextEl.focus();
      }
    } else {
      // Reps finished: complete this set and move to next set weight
      setActiveWorkout((prev) => {
        const loggedSets = { ...prev.loggedSets };
        if (!loggedSets[exerciseId]) {
          loggedSets[exerciseId] = {};
        }
        const currentSet = loggedSets[exerciseId][setIndex] || { completed: false, weight: 0, reps: 0 };
        const lastVal = getLastWorkoutSet(exerciseId, setIndex);

        // Autofill missing fields with previous workout values
        const finalWeight = currentSet.weight || lastVal.weight;
        const finalReps = currentSet.reps || lastVal.reps;

        loggedSets[exerciseId][setIndex] = {
          ...currentSet,
          weight: finalWeight,
          reps: finalReps,
          completed: true
        };

        if (timerAutoStart) {
          setTimeout(() => startRestTimer(restDuration), 100);
        }

        // Trigger confetti if workout is complete
        const totalSetsInPlan = selectedDayPlan.exercises.reduce((acc, ex) => acc + ex.sets, 0);
        let completedSetsCount = 0;
        selectedDayPlan.exercises.forEach(ex => {
          for (let i = 0; i < ex.sets; i++) {
            if (ex.id === exerciseId && i === setIndex) {
              completedSetsCount++;
            } else if (loggedSets[ex.id]?.[i]?.completed) {
              completedSetsCount++;
            }
          }
        });

        if (completedSetsCount === totalSetsInPlan) {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.8 },
            colors: ['#6366f1', '#a855f7', '#10b981']
          });
        }

        return { ...prev, loggedSets };
      });

      if (setIndex + 1 < currentEx.sets) {
        const nextId = `input-${exerciseId}-${setIndex + 1}-weight`;
        setTimeout(() => {
          const nextEl = document.getElementById(nextId);
          if (nextEl) {
            nextEl.focus();
          }
        }, 50);
      } else {
        // Last set of exercise: close keyboard
        closeKeypad();
      }
    }
  };

  const autofillSet = (exerciseId: string, setIndex: number, weight: number, reps: number) => {
    setActiveWorkout((prev) => {
      const loggedSets = { ...prev.loggedSets };
      if (!loggedSets[exerciseId]) {
        loggedSets[exerciseId] = {};
      }
      loggedSets[exerciseId][setIndex] = {
        completed: true,
        weight,
        reps
      };

      if (timerAutoStart) {
        setTimeout(() => startRestTimer(restDuration), 100);
      }

      // Check if it's the last set of the workout
      const totalSetsInPlan = selectedDayPlan.exercises.reduce((acc, ex) => acc + ex.sets, 0);
      let completedSetsCount = 0;
      selectedDayPlan.exercises.forEach(ex => {
        for (let i = 0; i < ex.sets; i++) {
          if (loggedSets[ex.id]?.[i]?.completed) {
            completedSetsCount++;
          }
        }
      });

      if (completedSetsCount === totalSetsInPlan) {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#6366f1', '#a855f7', '#10b981']
        });
      }

      return {
        ...prev,
        loggedSets
      };
    });
  };



  // --- PERSISTENCE EFFECTS ---
  useEffect(() => {
    localStorage.setItem('aura_active_workout', JSON.stringify(activeWorkout));
  }, [activeWorkout]);

  useEffect(() => {
    localStorage.setItem('aura_workout_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('aura_weight_logs', JSON.stringify(weightLogs));
  }, [weightLogs]);

  useEffect(() => {
    localStorage.setItem('aura_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    const today = getTodayString();
    localStorage.setItem(`aura_habits_${today}`, JSON.stringify(habits));
  }, [habits]);

  // Sync activeWorkout dayIndex with day selections
  const selectedDayPlan = WORKOUT_PLAN[currentDayIndex];

  // --- TIMER LOGIC ---
  useEffect(() => {
    if (timerIsRunning && timerTimeLeft > 0) {
      timerIntervalRef.current = window.setInterval(() => {
        setTimerTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerIsRunning, timerTimeLeft]);

  useEffect(() => {
    if (timerTimeLeft > 0) {
      setTimerProgress((timerTimeLeft / restDuration) * 100);
    } else {
      setTimerProgress(0);
    }
  }, [timerTimeLeft, restDuration]);

  const handleTimerComplete = () => {
    setTimerIsRunning(false);
    playSynthBeep();
    const timerCard = document.getElementById('floating-timer-card');
    if (timerCard) {
      timerCard.classList.add('pulse-glow-cyan');
      setTimeout(() => {
        timerCard.classList.remove('pulse-glow-cyan');
      }, 2000);
    }
  };

  const startRestTimer = (secs: number = restDuration) => {
    setRestDuration(secs);
    setTimerTimeLeft(secs);
    setTimerIsRunning(true);
  };

  const stopRestTimer = () => {
    setTimerIsRunning(false);
  };

  const adjustTimer = (secs: number) => {
    setTimerTimeLeft((prev) => {
      const newVal = prev + secs;
      return newVal < 0 ? 0 : newVal;
    });
  };

  const playSynthBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime); 
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); 
      
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      console.log('Web Audio context blocked or not supported');
    }
  };

  // --- WORKOUT ACTIONS ---
  const handleToggleSet = (exerciseId: string, setIndex: number) => {
    setActiveWorkout((prev) => {
      const loggedSets = { ...prev.loggedSets };
      if (!loggedSets[exerciseId]) {
        loggedSets[exerciseId] = {};
      }
      
      const currentSet = loggedSets[exerciseId][setIndex] || { completed: false, weight: 0, reps: 10 };
      const nextCompletedState = !currentSet.completed;
      
      loggedSets[exerciseId][setIndex] = {
        ...currentSet,
        completed: nextCompletedState
      };

      if (nextCompletedState && timerAutoStart) {
        setTimeout(() => startRestTimer(restDuration), 100);
      }

      const totalSetsInPlan = selectedDayPlan.exercises.reduce((acc, ex) => acc + ex.sets, 0);
      let completedSetsCount = 0;
      selectedDayPlan.exercises.forEach(ex => {
        for (let i = 0; i < ex.sets; i++) {
          if (ex.id === exerciseId && i === setIndex) {
            if (nextCompletedState) completedSetsCount++;
          } else if (loggedSets[ex.id]?.[i]?.completed) {
            completedSetsCount++;
          }
        }
      });

      if (completedSetsCount === totalSetsInPlan) {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#6366f1', '#a855f7', '#10b981']
        });
      }

      return {
        ...prev,
        dayIndex: currentDayIndex,
        loggedSets
      };
    });
  };

  const handleUpdateSetLog = (exerciseId: string, setIndex: number, field: 'weight' | 'reps', value: number) => {
    setActiveWorkout((prev) => {
      const loggedSets = { ...prev.loggedSets };
      if (!loggedSets[exerciseId]) {
        loggedSets[exerciseId] = {};
      }
      const currentSet = loggedSets[exerciseId][setIndex] || { completed: false, weight: 0, reps: 10 };
      
      loggedSets[exerciseId][setIndex] = {
        ...currentSet,
        [field]: Math.max(0, value)
      };

      return {
        ...prev,
        loggedSets
      };
    });
  };

  const resetCurrentWorkout = () => {
    if (window.confirm("Are you sure you want to clear your current progress for this day?")) {
      setActiveWorkout((prev) => {
        const loggedSets = { ...prev.loggedSets };
        selectedDayPlan.exercises.forEach((ex) => {
          if (loggedSets[ex.id]) {
            delete loggedSets[ex.id];
          }
        });
        return {
          ...prev,
          loggedSets
        };
      });
      stopRestTimer();
      setTimerTimeLeft(0);
    }
  };

  const finishWorkout = () => {
    let completedSetsCount = 0;
    let totalSetsInPlan = 0;
    let totalWeightAccum = 0;
    let weightCount = 0;

    selectedDayPlan.exercises.forEach((ex) => {
      totalSetsInPlan += ex.sets;
      for (let i = 0; i < ex.sets; i++) {
        const setLog = activeWorkout.loggedSets[ex.id]?.[i];
        if (setLog?.completed) {
          completedSetsCount++;
          if (setLog.weight > 0) {
            totalWeightAccum += setLog.weight;
            weightCount++;
          }
        }
      }
    });

    if (completedSetsCount === 0) {
      alert("Please log at least one set before finishing the workout!");
      return;
    }

    const avgWeight = weightCount > 0 ? Math.round((totalWeightAccum / weightCount) * 10) / 10 : 0;
    
    // Add to history
    const d = new Date();
    const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    
    const newEntry: WorkoutHistoryEntry = {
      id: 'h_' + Date.now(),
      date: dateStr,
      dayIndex: currentDayIndex,
      dayName: selectedDayPlan.name,
      dayTitle: selectedDayPlan.title,
      completedSets: completedSetsCount,
      totalSets: totalSetsInPlan,
      weightAverage: avgWeight,
      loggedSets: JSON.parse(JSON.stringify(activeWorkout.loggedSets))
    };

    setHistory((prev) => [newEntry, ...prev]);

    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#6366f1', '#3b82f6', '#a855f7']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#6366f1', '#3b82f6', '#a855f7']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());

    setActiveWorkout((prev) => {
      const loggedSets = { ...prev.loggedSets };
      selectedDayPlan.exercises.forEach((ex) => {
        delete loggedSets[ex.id];
      });
      return {
        ...prev,
        loggedSets
      };
    });

    stopRestTimer();
    setTimerTimeLeft(0);
    
    setTimeout(() => {
      setActiveTab('stats');
    }, 1500);
  };

  // --- NUTRITION CALCULATOR LOGIC ---
  const calculatedMacros = useMemo(() => {
    const w = profile.weightKg;
    const h = profile.heightCm;
    const a = profile.age;
    
    const bmr = 10 * w + 6.25 * h - 5 * a + 5;
    
    let activityMultiplier = 1.2;
    if (profile.activityLevel === 'light') activityMultiplier = 1.375;
    if (profile.activityLevel === 'moderate') activityMultiplier = 1.55;
    if (profile.activityLevel === 'active') activityMultiplier = 1.725;

    const maintenance = Math.round(bmr * activityMultiplier);
    const deficitTarget = maintenance - profile.targetCalDeficit;
    
    const proteinTarget = Math.round(w * 2.0);
    const fatTarget = Math.round((deficitTarget * 0.25) / 9);
    const carbTarget = Math.round((deficitTarget - (proteinTarget * 4) - (fatTarget * 9)) / 4);

    return {
      maintenance,
      deficitTarget,
      proteinTarget,
      fatTarget,
      carbTarget
    };
  }, [profile]);

  // --- WATER/CARDIO TRACKERS ---
  const handleToggleHabit = (field: keyof Omit<DailyHabits, 'date' | 'waterCups' | 'sleepHours'>) => {
    setHabits((prev) => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleWaterClick = (index: number) => {
    setHabits((prev) => {
      const newWaterCups = index + 1 === prev.waterCups ? index : index + 1;
      
      if (newWaterCups === 12 && prev.waterCups < 12) {
        confetti({
          particleCount: 40,
          scalar: 1.2,
          angle: 90,
          spread: 30,
          colors: ['#06b6d4', '#3b82f6']
        });
      }

      return {
        ...prev,
        waterCups: newWaterCups
      };
    });
  };

  // --- STATS LOGIC ---
  const handleAddWeightLog = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newWeightInput);
    if (isNaN(val) || val <= 0) return;

    const todayStr = new Date().toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
    const newLog: WeightLog = {
      id: 'w_' + Date.now(),
      date: todayStr,
      weight: val
    };

    setWeightLogs((prev) => {
      const filtered = prev.filter(l => l.date !== todayStr);
      return [...filtered, newLog].sort((a, b) => a.id.localeCompare(b.id));
    });
    
    setProfile(prev => ({ ...prev, weightKg: val }));
    setNewWeightInput('');

    confetti({
      particleCount: 20,
      spread: 30,
      colors: ['#6366f1', '#10b981']
    });
  };

  const deleteWeightLog = (id: string) => {
    setWeightLogs((prev) => prev.filter(l => l.id !== id));
  };

  const deleteHistoryEntry = (id: string) => {
    if (window.confirm("Delete this workout from history?")) {
      setHistory((prev) => prev.filter(h => h.id !== id));
    }
  };

  const currentStreak = useMemo(() => {
    if (history.length === 0) return 0;
    const uniqueDates = new Set(history.map(h => h.date));
    return uniqueDates.size;
  }, [history]);

  const completedSetsMetrics = useMemo(() => {
    let activeDayCompleted = 0;
    let activeDayTotal = 0;

    selectedDayPlan.exercises.forEach(ex => {
      activeDayTotal += ex.sets;
      for (let i = 0; i < ex.sets; i++) {
        if (activeWorkout.loggedSets[ex.id]?.[i]?.completed) {
          activeDayCompleted++;
        }
      }
    });

    return {
      activeDayCompleted,
      activeDayTotal,
      percentage: activeDayTotal > 0 ? Math.round((activeDayCompleted / activeDayTotal) * 100) : 0
    };
  }, [activeWorkout, selectedDayPlan]);

  const chartCoordinates = useMemo(() => {
    if (weightLogs.length < 2) return null;
    const weights = weightLogs.map(l => l.weight);
    const minW = Math.min(...weights) - 0.5;
    const maxW = Math.max(...weights) + 0.5;
    const diffW = maxW - minW || 1;

    const width = 500;
    const height = 180;
    const padding = 20;

    const points = weightLogs.map((log, idx) => {
      const x = padding + (idx / (weightLogs.length - 1)) * (width - 2 * padding);
      const y = height - padding - ((log.weight - minW) / diffW) * (height - 2 * padding);
      return { x, y };
    });

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const cpX1 = points[i-1].x + (points[i].x - points[i-1].x) / 2;
      const cpY1 = points[i-1].y;
      const cpX2 = points[i-1].x + (points[i].x - points[i-1].x) / 2;
      const cpY2 = points[i].y;
      path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${points[i].x} ${points[i].y}`;
    }

    const areaPath = `${path} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return { path, areaPath, points, minW, maxW };
  }, [weightLogs]);

  // GitHub style workout calendar heatmap grid (last 28 days)
  const heatmapDays = useMemo(() => {
    const days = [];
    const now = new Date();
    // Generate grid from 27 days ago to today
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateString = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      const hasWorkout = history.some(h => h.date === dateString);
      days.push({
        dateLabel: d.getDate(),
        hasWorkout,
        dateString
      });
    }
    return days;
  }, [history]);

  const toggleExerciseDetails = (exId: string) => {
    setExpandedExercise(prev => prev === exId ? null : exId);
  };

  // Water canister fill math
  const waterPercent = Math.min(100, Math.round((habits.waterCups / 12) * 100));

  // Weekly muscle group volume distribution
  const muscleGroups = [
    { name: 'Core & Abs', sets: 18, color: '#a855f7' },
    { name: 'Legs & Glutes', sets: 12, color: '#10b981' },
    { name: 'Shoulders & Arms', sets: 12, color: '#f97316' },
    { name: 'Chest', sets: 9, color: '#06b6d4' },
    { name: 'Back', sets: 9, color: '#6366f1' }
  ];

  return (
    <div className="app-container">
      
      {/* --- HEADER --- */}
      <header className="app-header">
        <div className="brand-wrapper">
          <span className="brand-icon">
            <Dumbbell className="w-6 h-6" />
          </span>
          <div>
            <h1 className="brand-title">
              AURA<span className="text-gradient">.FIT</span>
            </h1>
            <p className="brand-subtitle">
              Aesthetic Body & Abs Tracker
            </p>
          </div>
        </div>

        <div className="target-badge">
          <span className="target-badge-dot" />
          <span>Target: 73kg Male • Abs Focus</span>
        </div>
      </header>

      {/* --- NAVIGATION TABS --- */}
      <div className="tabs-capsule-bar">
        <button
          onClick={() => setActiveTab('workout')}
          className={`tab-pill ${activeTab === 'workout' ? 'active' : ''}`}
        >
          <Activity className="w-4 h-4" />
          Workouts
        </button>
        <button
          onClick={() => setActiveTab('lifestyle')}
          className={`tab-pill ${activeTab === 'lifestyle' ? 'active' : ''}`}
        >
          <Flame className="w-4 h-4" />
          Abs & Habits
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`tab-pill ${activeTab === 'stats' ? 'active' : ''}`}
        >
          <Calendar className="w-4 h-4" />
          Stats & Weight
        </button>
      </div>

      {/* --- CONTENT WINDOW --- */}
      <main>
        
        {/* ================= TAB 1: WORKOUTS ================= */}
        {activeTab === 'workout' && (
          <div>
            
            {/* Day Selector */}
            <div className="days-grid">
              {WORKOUT_PLAN.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setCurrentDayIndex(idx);
                    setExpandedExercise(null);
                  }}
                  className={`day-card ${currentDayIndex === idx ? `active-${idx}` : ''}`}
                >
                  <div className="day-card-label">
                    {day.name}
                  </div>
                  <div className="day-card-title">
                    {day.title}
                  </div>
                  <div className="day-card-subtitle">
                    {day.subtitle}
                  </div>
                  {currentDayIndex === idx && (
                    <div className={`day-glow-decoration bg-${idx}`} />
                  )}
                </button>
              ))}
            </div>

            {/* Current Workout Status */}
            <div className="premium-card current-workout-panel">
              <div className="routine-title-wrapper">
                <h2 className="routine-title">
                  {selectedDayPlan.title}
                  <span className="routine-badge">
                    {selectedDayPlan.exercises.length} Exercises
                  </span>
                </h2>
                <p className="routine-subtitle">
                  {selectedDayPlan.subtitle} • Complete all sets to finish.
                </p>
              </div>

              <div className="completion-analytics">
                <div className="progress-donut">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="26" cy="26" r="22" className="stroke-zinc-800 fill-none" strokeWidth="3" />
                    <circle
                      cx="26"
                      cy="26"
                      r="22"
                      className="fill-none"
                      style={{
                        transition: 'stroke-dashoffset 0.5s ease',
                        stroke: currentDayIndex === 0 ? '#06b6d4' : currentDayIndex === 1 ? '#a855f7' : '#f97316'
                      }}
                      strokeWidth="3"
                      strokeDasharray={2 * Math.PI * 22}
                      strokeDashoffset={2 * Math.PI * 22 * (1 - completedSetsMetrics.percentage / 100)}
                    />
                  </svg>
                  <span className="progress-donut-text">
                    {completedSetsMetrics.percentage}%
                  </span>
                </div>
                <div className="analytics-content">
                  <div className="analytics-metric">
                    {completedSetsMetrics.activeDayCompleted} / {completedSetsMetrics.activeDayTotal} Sets
                  </div>
                  <div className="analytics-label">Logged This Session</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="workout-actions">
                <button
                  onClick={finishWorkout}
                  disabled={completedSetsMetrics.activeDayCompleted === 0}
                  className="btn-complete-workout"
                >
                  <Trophy className="w-4 h-4" />
                  Complete Workout Session
                </button>
                <button
                  onClick={resetCurrentWorkout}
                  disabled={completedSetsMetrics.activeDayCompleted === 0}
                  className="btn-reset-session"
                  title="Reset Workout"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Exercises List */}
            <div className="exercise-list">
              {selectedDayPlan.exercises.map((ex, exIdx) => {
                const loggedEx = activeWorkout.loggedSets[ex.id] || {};
                const completedSetsCount = Object.values(loggedEx).filter(s => s.completed).length;
                const isExComplete = completedSetsCount === ex.sets;

                return (
                  <div
                    key={ex.id}
                    className={`exercise-node ${isExComplete ? 'complete' : ''}`}
                  >
                    {/* Exercise Header */}
                    <div
                      onClick={() => toggleExerciseDetails(ex.id)}
                      className="exercise-trigger"
                    >
                      <div className="exercise-title-section">
                        <div className={`exercise-num-pill ${isExComplete ? 'complete' : ''}`}>
                          {isExComplete ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <span>{exIdx + 1}</span>}
                        </div>

                        <div className="exercise-label-block">
                          <h3 className="exercise-name">{ex.name}</h3>
                          <div className="exercise-details-row">
                            <span className={`exercise-badge-tag tag-${ex.type}`}>
                              {ex.type}
                            </span>
                            <span className="exercise-param-guide">
                              {ex.sets} sets × {ex.reps}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="exercise-status-side">
                        {completedSetsCount > 0 && !isExComplete && (
                          <span className="logged-indicator">
                            {completedSetsCount}/{ex.sets} logged
                          </span>
                        )}
                        {expandedExercise === ex.id ? (
                          <ChevronUp className="w-4 h-4 text-zinc-primary" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-zinc-primary" />
                        )}
                      </div>
                    </div>

                    {/* Collapsible details and log list */}
                    {expandedExercise === ex.id && (
                      <div className="exercise-collapse-body">
                        <div className="collapse-padding">
                          {/* Instruction text */}
                          <div className="instructions-panel">
                            <Info className="w-4 h-4 instructions-panel-icon" />
                            <div>
                              <span style={{ fontWeight: 'bold', color: '#fff' }}>Execution Tip: </span>
                              {ex.notes}
                            </div>
                          </div>

                          {/* Set Logger Rows */}
                          <div className="set-grid-layout">
                            <div className="grid-row-header">
                              <div>Set</div>
                              <div style={{ textAlign: 'center' }}>Weight (kg)</div>
                              <div style={{ textAlign: 'center' }}>Reps</div>
                              <div style={{ textAlign: 'right' }}>Log</div>
                            </div>

                            {[...Array(ex.sets)].map((_, sIdx) => {
                              const setLog = loggedEx[sIdx] || { completed: false, weight: 0, reps: 0 };

                              
                              const lastWorkoutSet = getLastWorkoutSet(ex.id, sIdx);

                              return (
                                <div
                                  key={sIdx}
                                  className={`grid-row-item ${setLog.completed ? 'active-logged' : ''}`}
                                >
                                  <div className="grid-set-number">
                                    Set {sIdx + 1}
                                  </div>

                                  {/* Weight Display Capsule */}
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <input
                                      id={`input-${ex.id}-${sIdx}-weight`}
                                      type="text"
                                      inputMode="decimal"
                                      pattern="[0-9]*\.?[0-9]*"
                                      className={`inline-set-input weight-input ${activeInputCell?.exerciseId === ex.id && activeInputCell?.setIndex === sIdx && activeInputCell?.field === 'weight' ? `active-editing-${currentDayIndex}` : ''} ${!setLog.weight ? 'empty-ghost' : ''}`}
                                      placeholder={String(lastWorkoutSet.weight)}
                                      value={
                                        activeInputCell?.exerciseId === ex.id && activeInputCell?.setIndex === sIdx && activeInputCell?.field === 'weight'
                                          ? keypadValue
                                          : setLog.weight || ''
                                      }
                                      onChange={(e) => {
                                        const valStr = e.target.value;
                                        if (valStr === '' || /^\d*\.?\d*$/.test(valStr)) {
                                          setKeypadValue(valStr);
                                          const parsed = parseFloat(valStr);
                                          handleUpdateSetLog(ex.id, sIdx, 'weight', isNaN(parsed) ? 0 : parsed);
                                        }
                                      }}
                                      onFocus={() => openKeypad(ex.id, sIdx, 'weight')}
                                      onBlur={() => {
                                        setTimeout(() => {
                                          setActiveInputCell(curr => {
                                            if (curr?.exerciseId === ex.id && curr?.setIndex === sIdx && curr?.field === 'weight') {
                                              return null;
                                            }
                                            return curr;
                                          });
                                        }, 150);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          advanceFocus(ex.id, sIdx, 'weight');
                                        }
                                      }}
                                    />
                                    <div
                                      className="last-value-ghost-badge"
                                      onMouseDown={(e) => {
                                        e.preventDefault();
                                        autofillSet(ex.id, sIdx, lastWorkoutSet.weight, lastWorkoutSet.reps);
                                        setTimeout(() => {
                                          document.getElementById(`input-${ex.id}-${sIdx}-weight`)?.focus();
                                        }, 50);
                                      }}
                                      title="Tap to autofill previous values"
                                    >
                                      Last: {lastWorkoutSet.weight}kg × {lastWorkoutSet.reps}
                                    </div>
                                  </div>

                                  {/* Reps Display Capsule */}
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <input
                                      id={`input-${ex.id}-${sIdx}-reps`}
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      className={`inline-set-input reps-input ${activeInputCell?.exerciseId === ex.id && activeInputCell?.setIndex === sIdx && activeInputCell?.field === 'reps' ? `active-editing-${currentDayIndex}` : ''} ${!setLog.reps ? 'empty-ghost' : ''}`}
                                      placeholder={String(lastWorkoutSet.reps)}
                                      value={
                                        activeInputCell?.exerciseId === ex.id && activeInputCell?.setIndex === sIdx && activeInputCell?.field === 'reps'
                                          ? keypadValue
                                          : setLog.reps || ''
                                      }
                                      onChange={(e) => {
                                        const valStr = e.target.value;
                                        if (valStr === '' || /^\d*$/.test(valStr)) {
                                          setKeypadValue(valStr);
                                          const parsed = parseInt(valStr);
                                          handleUpdateSetLog(ex.id, sIdx, 'reps', isNaN(parsed) ? 0 : parsed);
                                        }
                                      }}
                                      onFocus={() => openKeypad(ex.id, sIdx, 'reps')}
                                      onBlur={() => {
                                        setTimeout(() => {
                                          setActiveInputCell(curr => {
                                            if (curr?.exerciseId === ex.id && curr?.setIndex === sIdx && curr?.field === 'reps') {
                                              return null;
                                            }
                                            return curr;
                                          });
                                        }, 150);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          advanceFocus(ex.id, sIdx, 'reps');
                                        }
                                      }}
                                    />
                                  </div>

                                  {/* Larger custom checkbox */}
                                  <div className="set-check-wrapper">
                                    <label className="custom-checkmark-large">
                                      <input
                                        type="checkbox"
                                        checked={setLog.completed}
                                        onChange={() => {
                                          if (!setLog.completed) {
                                            if (!setLog.weight || !setLog.reps) {
                                              autofillSet(ex.id, sIdx, setLog.weight || lastWorkoutSet.weight, setLog.reps || lastWorkoutSet.reps);
                                            } else {
                                              handleToggleSet(ex.id, sIdx);
                                            }
                                          } else {
                                            handleToggleSet(ex.id, sIdx);
                                          }
                                        }}
                                      />
                                      <span className="checkmark-large"></span>
                                    </label>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 2: ABS & HABITS ================= */}
        {activeTab === 'lifestyle' && (
          <div>
            
            {/* Calorie Deficit & Protein Calculator */}
            <div className="premium-card" style={{ marginBottom: '24px' }}>
              <div className="section-head">
                <Apple className="w-5 h-5 text-purple-400" />
                <h2 className="section-head-title">Aesthetic Body Nutrition Configurator</h2>
              </div>
              <p className="section-tagline">
                To reveal abs, you must be in a consistent calorie deficit. Input your stats below to compute your recommended target deficit intake and custom protein breakdown.
              </p>

              <div className="form-grid-layout">
                <div className="form-item">
                  <label className="form-label">Weight (kg)</label>
                  <div className="form-input-container">
                    <input
                      type="number"
                      value={profile.weightKg}
                      onChange={(e) => setProfile(prev => ({ ...prev, weightKg: parseFloat(e.target.value) || 0 }))}
                      style={{ width: '100%' }}
                    />
                    <span className="form-unit-text">KG</span>
                  </div>
                </div>

                <div className="form-item">
                  <label className="form-label">Height (cm)</label>
                  <div className="form-input-container">
                    <input
                      type="number"
                      value={profile.heightCm}
                      onChange={(e) => setProfile(prev => ({ ...prev, heightCm: parseInt(e.target.value) || 0 }))}
                      style={{ width: '100%' }}
                    />
                    <span className="form-unit-text">CM</span>
                  </div>
                </div>

                <div className="form-item">
                  <label className="form-label">Age (Years)</label>
                  <input
                    type="number"
                    value={profile.age}
                    onChange={(e) => setProfile(prev => ({ ...prev, age: parseInt(e.target.value) || 0 }))}
                    style={{ width: '100%' }}
                  />
                </div>

                <div className="form-item">
                  <label className="form-label">Activity Multiplier</label>
                  <select
                    value={profile.activityLevel}
                    onChange={(e) => setProfile(prev => ({ ...prev, activityLevel: e.target.value as any }))}
                    style={{ width: '100%' }}
                  >
                    <option value="sedentary">Sedentary (No exercise)</option>
                    <option value="light">Lightly Active (1-2x/week)</option>
                    <option value="moderate">Moderately Active (3-4x/week)</option>
                    <option value="active">Very Active (5+ workouts/week)</option>
                  </select>
                </div>
              </div>

              {/* Calculations Output */}
              <div className="calc-sheet">
                <div className="macros-flex-grid">
                  <div className="macro-box">
                    <div className="macro-box-label">Maintenance</div>
                    <div className="macro-box-value">{calculatedMacros.maintenance} kcal</div>
                  </div>
                  <div className="macro-box">
                    <div className="macro-box-label" style={{ color: '#22d3ee' }}>Deficit Target</div>
                    <div className="macro-box-value color-cyan">{calculatedMacros.deficitTarget} kcal</div>
                  </div>
                  <div className="macro-box">
                    <div className="macro-box-label" style={{ color: '#c084fc' }}>Protein Target</div>
                    <div className="macro-box-value color-purple">{calculatedMacros.proteinTarget}g</div>
                  </div>
                </div>

                <div className="macro-summary-bar-wrapper">
                  <div className="macro-legend-row">
                    <span>Macro Ratios Distribution:</span>
                    <span style={{ fontSize: '0.65rem', color: '#71717a' }}>Carbs: {calculatedMacros.carbTarget}g • Fats: {calculatedMacros.fatTarget}g</span>
                  </div>
                  <div className="bar-distribution">
                    <div style={{ width: '40%', backgroundColor: '#a855f7' }} title="Protein" />
                    <div style={{ width: '40%', backgroundColor: '#06b6d4' }} title="Carbs" />
                    <div style={{ width: '20%', backgroundColor: '#f97316' }} title="Fats" />
                  </div>
                </div>
              </div>
            </div>

            {/* Hydration & Cardio trackers */}
            <div className="lifestyle-columns">
              
              {/* Daily Hydration with animated Waving Canister */}
              <div className="premium-card hydration-box">
                <div style={{ width: '100%' }}>
                  <div className="section-head">
                    <Droplet className="w-5 h-5 text-cyan-400" />
                    <h3 className="section-head-title">Abs Definition Hydration</h3>
                  </div>
                  <p className="section-tagline" style={{ marginBottom: '16px' }}>
                    Water flush eliminates subcutaneous bloating. Target: 3.0L.
                  </p>
                </div>

                {/* Animated wave jar */}
                <div className="water-canister">
                  <div className="water-fill-level" style={{ height: `${waterPercent}%` }}>
                    <div className="water-wave-overlay" />
                  </div>
                  <span className="canister-percentage-tag">
                    {waterPercent}%
                  </span>
                </div>

                <div className="water-logger-pills">
                  {[...Array(12)].map((_, idx) => {
                    const active = idx < habits.waterCups;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleWaterClick(idx)}
                        className={`pill-glass ${active ? 'active' : ''}`}
                      >
                        <Droplet className="w-4 h-4" style={{ fill: active ? 'rgba(34, 211, 238, 0.4)' : 'none' }} />
                        <span className="pill-glass-vol">{idx * 250 + 250}ml</span>
                      </button>
                    );
                  })}
                </div>

                <div className="hydration-summary-tag">
                  <span style={{ color: '#a1a1aa' }}>Total Consumption:</span>
                  <span style={{ color: '#22d3ee' }}>{habits.waterCups * 250} ml / 3000 ml</span>
                </div>
              </div>

              {/* Cardio & Habit Checklist */}
              <div className="premium-card habits-card">
                <div>
                  <div className="section-head">
                    <Activity className="w-5 h-5 text-orange-400" />
                    <h3 className="section-head-title">Abs Accelerator Habits</h3>
                  </div>
                  <p className="section-tagline" style={{ marginBottom: '16px' }}>
                    Deficit parameters checklist to maximize visual abdominal definition.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="checklist-rows">
                    {/* Cal deficit */}
                    <div
                      onClick={() => handleToggleHabit('calorieDeficitMet')}
                      className="checklist-row-item"
                    >
                      <div className="checklist-chk-group">
                        <div className={`checklist-box-mock ${habits.calorieDeficitMet ? 'checked' : ''}`}>
                          {habits.calorieDeficitMet && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span>In Consistent Calorie Deficit</span>
                      </div>
                      <span className="checklist-badge blue">-{profile.targetCalDeficit} kcal</span>
                    </div>

                    {/* Protein Met */}
                    <div
                      onClick={() => handleToggleHabit('proteinMet')}
                      className="checklist-row-item"
                    >
                      <div className="checklist-chk-group">
                        <div className={`checklist-box-mock ${habits.proteinMet ? 'checked' : ''}`}>
                          {habits.proteinMet && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span>Hit Daily Protein Target</span>
                      </div>
                      <span className="checklist-badge purple">{calculatedMacros.proteinTarget}g</span>
                    </div>

                    {/* Cardio completed */}
                    <div
                      onClick={() => handleToggleHabit('cardioCompleted')}
                      className="checklist-row-item"
                    >
                      <div className="checklist-chk-group">
                        <div className={`checklist-box-mock ${habits.cardioCompleted ? 'checked' : ''}`}>
                          {habits.cardioCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span>20-30m Moderate Cardio Session</span>
                      </div>
                      <span className="checklist-badge orange">Cardio</span>
                    </div>
                  </div>

                  {/* Sleep tracking slider */}
                  <div className="sleep-input-slider-box">
                    <div className="sleep-label-row">
                      <span style={{ color: '#a1a1aa', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Moon className="w-3.5 h-3.5 text-indigo-400" /> Sleep Duration
                      </span>
                      <span style={{ fontWeight: 'bold', color: '#c084fc' }}>{habits.sleepHours} Hours</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="10"
                      step="0.5"
                      value={habits.sleepHours}
                      onChange={(e) => setHabits(prev => ({ ...prev, sleepHours: parseFloat(e.target.value) }))}
                      style={{ marginTop: '6px' }}
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* Premium Banner Advice */}
            <div className="premium-tip-banner">
              <Info className="w-6 h-6 text-purple-400" style={{ flexShrink: 0 }} />
              <div className="premium-tip-txt">
                <span style={{ fontWeight: 'bold', color: '#fff', display: 'block', marginBottom: '2px' }}>Aesthetic Core Guidelines</span>
                Abdominal definition requires lower body fat levels. Pair your calorie deficits with consistent cardio (2-3 sessions weekly) and a strict 7-9 hours sleep recovery pattern to minimize cortisol levels, which often lead to midsection water retention.
              </div>
            </div>

          </div>
        )}

        {/* ================= TAB 3: STATS & WEIGHT LOGS ================= */}
        {activeTab === 'stats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Streak & summary cards */}
            <div className="metrics-quad-grid">
              <div className="premium-card metric-quad-card">
                <div className="metric-quad-title">Workout Streak</div>
                <div className="metric-quad-val">
                  <Flame className="w-5 h-5 text-orange-500" style={{ fill: 'rgba(249, 115, 22, 0.2)' }} />
                  {currentStreak} <span className="metric-quad-unit">days</span>
                </div>
              </div>

              <div className="premium-card metric-quad-card">
                <div className="metric-quad-title">Workouts Done</div>
                <div className="metric-quad-val">
                  <Trophy className="w-5 h-5 text-cyan-400" />
                  {history.length} <span className="metric-quad-unit">sessions</span>
                </div>
              </div>

              <div className="premium-card metric-quad-card">
                <div className="metric-quad-title">Total Sets</div>
                <div className="metric-quad-val">
                  <Check className="w-5 h-5 text-emerald-400" />
                  {history.reduce((sum, h) => sum + h.completedSets, 0)} <span className="metric-quad-unit">sets</span>
                </div>
              </div>

              <div className="premium-card metric-quad-card">
                <div className="metric-quad-title">Current Weight</div>
                <div className="metric-quad-val">
                  <Scale className="w-5 h-5 text-purple-400" />
                  {weightLogs[weightLogs.length - 1]?.weight || profile.weightKg} <span className="metric-quad-unit">kg</span>
                </div>
              </div>
            </div>

            {/* WEIGHT LOGGER & GRAPH */}
            <div className="premium-card">
              <div className="trend-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrendingDown className="w-5 h-5 text-cyan-400" />
                  <h2 className="panel-title-text">Body Re-composition Trend</h2>
                </div>
                
                {/* Weight Logger Form */}
                <form onSubmit={handleAddWeightLog} className="trend-log-form">
                  <input
                    type="number"
                    value={newWeightInput}
                    onChange={(e) => setNewWeightInput(e.target.value)}
                    placeholder="Log weight (e.g. 72.5)"
                    className="trend-input"
                    step="0.1"
                  />
                  <button
                    type="submit"
                    className="trend-log-btn"
                  >
                    Log Weight
                  </button>
                </form>
              </div>

              {/* SVG GRAPH */}
              <div className="trend-svg-container">
                {weightLogs.length >= 2 ? (
                  <div className="trend-svg-canvas">
                    <svg viewBox="0 0 500 180" className="w-full h-full" style={{ overflow: 'visible' }}>
                      <defs>
                        <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#38bdf8" />
                          <stop offset="100%" stopColor="#a855f7" />
                        </linearGradient>
                      </defs>

                      {/* Grid lines */}
                      <line x1="20" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                      <line x1="20" y1="90" x2="480" y2="90" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                      <line x1="20" y1="160" x2="480" y2="160" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

                      {/* Chart Area Fill */}
                      {chartCoordinates && (
                        <path d={chartCoordinates.areaPath} fill="url(#chartGlow)" />
                      )}

                      {/* Chart Line */}
                      {chartCoordinates && (
                        <path
                          d={chartCoordinates.path}
                          fill="none"
                          stroke="url(#lineGrad)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Coordinate Dots */}
                      {chartCoordinates && chartCoordinates.points.map((pt, idx) => (
                        <g key={idx}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="4"
                            fill="#06070a"
                            stroke="#818cf8"
                            strokeWidth="2.5"
                          />
                          {/* Hover tooltip label */}
                          <text
                            x={pt.x}
                            y={pt.y - 10}
                            textAnchor="middle"
                            fill="#fff"
                            fontSize="8"
                            fontWeight="bold"
                          >
                            {weightLogs[idx].weight}kg
                          </text>
                          {/* Date X axis label */}
                          <text
                            x={pt.x}
                            y="176"
                            textAnchor="middle"
                            fill="#52525b"
                            fontSize="8"
                          >
                            {weightLogs[idx].date}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                ) : (
                  <div style={{ height: '176px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#52525b' }}>
                    <Scale className="w-8 h-8 mb-2" style={{ opacity: 0.3 }} />
                    <p style={{ fontSize: '0.75rem' }}>Log weight on multiple days to view your weight trend graph.</p>
                  </div>
                )}
              </div>

              {/* Weight Records list */}
              <div className="weight-records-drawer">
                <details className="group">
                  <summary className="weight-records-summary">
                    <span>Manage Weight Records ({weightLogs.length})</span>
                    <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" style={{ transform: 'none' }} />
                  </summary>
                  <div className="weight-records-grid">
                    {weightLogs.map((log) => (
                      <div key={log.id} className="weight-record-pill">
                        <div>
                          <span className="weight-record-val">{log.weight} kg</span>
                          <span className="weight-record-date">{log.date}</span>
                        </div>
                        <button
                          onClick={() => deleteWeightLog(log.id)}
                          className="weight-record-del"
                          title="Delete weight record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            </div>

            {/* GITHUB STYLE WORKOUT HEATMAP & MUSCLE VOLUME */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              
              {/* Heatmap calendar */}
              <div className="premium-card heatmap-card">
                <div className="section-head">
                  <Calendar className="w-5 h-5 text-indigo-400" />
                  <h3 className="section-head-title">Workout Consistency</h3>
                </div>
                <p className="section-tagline" style={{ marginBottom: '12px' }}>
                  Last 28 days activity heatmap.
                </p>

                <div className="heatmap-grid">
                  {heatmapDays.map((day, idx) => (
                    <div
                      key={idx}
                      className={`heatmap-day ${day.hasWorkout ? 'workout-done' : ''}`}
                      title={`${day.dateString}: ${day.hasWorkout ? 'Workout Completed' : 'Rest Day'}`}
                    >
                      <span className="heatmap-day-label">{day.dateLabel}</span>
                    </div>
                  ))}
                </div>

                <div className="heatmap-legend-row">
                  <div className="legend-item">
                    <span className="legend-dot" style={{ backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.03)' }} />
                    <span>Rest Day</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)' }} />
                    <span>Workout Completed</span>
                  </div>
                </div>
              </div>

              {/* Muscle Volume split */}
              <div className="premium-card" style={{ padding: '24px' }}>
                <div className="section-head">
                  <Dumbbell className="w-5 h-5 text-emerald-400" />
                  <h3 className="section-head-title">Muscle Set Volume</h3>
                </div>
                <p className="section-tagline" style={{ marginBottom: '16px' }}>
                  Weekly target volume distribution.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {muscleGroups.map((group, idx) => (
                    <div key={idx} style={{ textAlign: 'left' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '4px' }}>
                        <span style={{ fontWeight: '700', color: '#fff' }}>{group.name}</span>
                        <span style={{ color: group.color, fontWeight: '750' }}>{group.sets} sets/wk</span>
                      </div>
                      <div style={{ height: '6px', borderRadius: '3px', backgroundColor: 'rgba(255,255,255,0.03)', overflow: 'hidden' }}>
                        <div style={{ width: `${(group.sets / 18) * 100}%`, height: '100%', backgroundColor: group.color, borderRadius: '3px' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Workout History Logs */}
            <div className="premium-card">
              <h2 className="panel-title-text" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar className="w-5 h-5 text-purple-400" />
                Workout History Logs
              </h2>

              <div className="history-scroller">
                {history.length > 0 ? (
                  history.map((log) => (
                    <div
                      key={log.id}
                      className="history-card-item"
                    >
                      <div className="history-card-header-block">
                        <div className="history-card-title">
                          <span>{log.dayName}: {log.dayTitle}</span>
                          <span className="history-card-badge">
                            Completed
                          </span>
                        </div>
                        <div className="history-card-timestamp">
                          Completed {log.completedSets} of {log.totalSets} sets on {log.date}
                        </div>
                      </div>

                      <div className="history-card-metrics">
                        <div>
                          <div className="history-card-value">
                            {log.weightAverage > 0 ? `${log.weightAverage} kg avg` : 'Abs only'}
                          </div>
                          <div className="history-card-metric-label">Intensity</div>
                        </div>

                        <button
                          onClick={() => deleteHistoryEntry(log.id)}
                          className="btn-history-del"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '32px 0', textAlign: 'center', color: '#52525b', fontSize: '0.75rem' }}>
                    No workouts logged yet. Go to Workouts to log your first session!
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* --- FLOATING REST TIMER --- */}
      <div
        id="floating-timer-card"
        className="timer-capsule"
        style={{
          transform: timerTimeLeft > 0 ? 'translateY(0)' : 'translateY(100px)',
          opacity: timerTimeLeft > 0 ? 1 : 0,
          pointerEvents: timerTimeLeft > 0 ? 'auto' : 'none'
        }}
      >
        <div className="timer-capsule-head">
          <div className="timer-capsule-title">
            <Clock className="w-4 h-4 text-cyan-400 animate-spin-slow" />
            <span>Rest Interval Active</span>
          </div>
          <button
            onClick={() => setTimerTimeLeft(0)}
            className="timer-capsule-close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="timer-panel-body">
          <div className="timer-ring-visualizer">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="32" cy="32" r="28" className="stroke-zinc-800 fill-none" strokeWidth="3.5" />
              <circle
                cx="32"
                cy="32"
                r="28"
                className="stroke-cyan-400 fill-none"
                style={{ transition: 'stroke-dashoffset 0.25s linear' }}
                strokeWidth="3.5"
                strokeDasharray={2 * Math.PI * 28}
                strokeDashoffset={2 * Math.PI * 28 * (1 - timerProgress / 100)}
              />
            </svg>
            <span className="timer-countdown-digits">
              {Math.floor(timerTimeLeft / 60)}:{String(timerTimeLeft % 60).padStart(2, '0')}
            </span>
          </div>

          <div className="timer-panel-controls">
            <div className="timer-target-display">
              <span>Target: {restDuration}s</span>
              <button
                onClick={() => adjustTimer(15)}
                className="btn-add-timer-seconds"
              >
                +15s
              </button>
            </div>
            
            <div className="timer-btns-row">
              <button
                onClick={() => setTimerIsRunning(!timerIsRunning)}
                className={`btn-timer-trigger ${timerIsRunning ? 'running' : 'paused'}`}
              >
                {timerIsRunning ? (
                  <>
                    <Pause className="w-3 h-3 fill-white" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-white" /> Resume
                  </>
                )}
              </button>
              <button
                onClick={() => setTimerTimeLeft(restDuration)}
                className="btn-timer-clear"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="timer-options-footer">
          <span>Auto-start timer:</span>
          <label style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={timerAutoStart}
              onChange={() => setTimerAutoStart(!timerAutoStart)}
              style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
            />
            <div
              style={{
                width: '28px',
                height: '16px',
                backgroundColor: timerAutoStart ? '#6366f1' : '#27272a',
                borderRadius: '9999px',
                transition: 'background-color 0.2s',
                position: 'relative'
              }}
            >
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  backgroundColor: '#fff',
                  borderRadius: '50%',
                  position: 'absolute',
                  top: '2px',
                  left: timerAutoStart ? '14px' : '2px',
                  transition: 'left 0.2s'
                }}
              />
            </div>
          </label>
        </div>
      </div>

      {/* --- FOOTER REST CONFIGURATION PANEL (If rest timer is hidden) --- */}
      {timerTimeLeft === 0 && (
        <div className="timer-collapsed-pill">
          <Clock className="w-4 h-4 text-cyan-400" />
          <span className="timer-pill-label">Rest:</span>
          <select
            value={restDuration}
            onChange={(e) => setRestDuration(parseInt(e.target.value))}
            className="timer-pill-dropdown"
          >
            <option value="30">30s rest</option>
            <option value="60">60s rest</option>
            <option value="90">90s rest</option>
            <option value="120">120s rest</option>
          </select>
          <button
            onClick={() => startRestTimer(restDuration)}
            className="btn-pill-start"
          >
            <Play className="w-3 h-3 fill-indigo-400" style={{ marginLeft: '1px' }} />
          </button>
        </div>
      )}

      {/* --- FOOTER CREDITS --- */}
      <footer className="app-credits-footer">
        <p className="app-credits-flex">
          Crafted for aesthetic progress & visible abs. Made with <Heart className="w-3.5 h-3.5 text-red-500" style={{ fill: '#f43f5e', color: '#f43f5e' }} />
        </p>
        <p className="app-disclaimer-txt">
          Always consult a fitness professional before beginning any new training program. Maintain a calorie deficit for core definition.
        </p>
      </footer>

      {/* --- FLOATING KEYBOARD ACCESSORY BAR SYSTEM --- */}
      {activeInputCell && (
        <div
          className="keyboard-accessory-bar"
          style={{ bottom: `${viewportBottom}px` }}
        >
          {/* Active set title */}
          <div className="accessory-info-text">
            {selectedDayPlan.exercises.find(ex => ex.id === activeInputCell.exerciseId)?.name} • S{activeInputCell.setIndex + 1}
          </div>

          {/* Quick shortcuts list */}
          <div className="accessory-shortcuts-list">
            {/* Last workout value button */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                applyLastWorkoutValue();
              }}
              className="accessory-shortcut-btn btn-last"
              title="Copy previous value"
            >
              Last
            </button>

            {/* Increments */}
            {activeInputCell.field === 'weight' ? (
              <>
                {[-5, -2.5, 2.5, 5].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      adjustFocusedValue(inc);
                    }}
                    className="accessory-shortcut-btn"
                  >
                    {inc > 0 ? `+${inc}` : inc}
                  </button>
                ))}
              </>
            ) : (
              <>
                {[-2, -1, 1, 2].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      adjustFocusedValue(inc);
                    }}
                    className="accessory-shortcut-btn"
                  >
                    {inc > 0 ? `+${inc}` : inc}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Right action button */}
          <div className="accessory-actions-group">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                advanceFocus(activeInputCell.exerciseId, activeInputCell.setIndex, activeInputCell.field);
              }}
              className="btn-accessory-done"
            >
              <Check className="w-3.5 h-3.5" />
              {activeInputCell.field === 'weight' ? 'Next' : 'Done'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
