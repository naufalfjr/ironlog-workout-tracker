export type DayKey = 'senin' | 'rabu' | 'kamis';

export type ElbowRiskType = 'none' | 'overhead' | 'pushup';

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroup: string;
  defaultUnilateral?: boolean;
  elbowRisk: ElbowRiskType;
  elbowNote?: string;
}

export interface TemplateSlot {
  id: string;
  label: string;
  activeExerciseId: string;
  alternativeIds: string[];
}

export interface WorkoutTemplate {
  dayKey: DayKey;
  dayLabel: string;
  title: string;
  subtitle: string;
  slots: TemplateSlot[];
}

export interface SetEntry {
  id: string;
  weight: number;
  reps: number;
  isUnilateral: boolean;
  completed: boolean;
}

export interface ExerciseLog {
  slotId: string;
  exerciseId: string;
  exerciseName: string;
  sets: SetEntry[];
}

export interface WorkoutSession {
  id: string;
  dayKey: DayKey;
  dayLabel: string;
  workoutTitle: string;
  dateISO: string; // YYYY-MM-DD
  startedAt: string;
  completedAt: string;
  rightElbowPain: boolean;
  notes?: string;
  exercises: ExerciseLog[];
}

export interface UserProfile {
  currentWeightKg: number;
  targetWeightMinKg: number;
  targetWeightMaxKg: number;
  rightElbowPainDefault: boolean;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  exercises: Record<string, ExerciseDefinition>;
  templates: Record<DayKey, WorkoutTemplate>;
  sessions: WorkoutSession[];
}
