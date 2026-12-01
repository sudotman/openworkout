/**
 * What the home screen answers before a session: which routine is due, which
 * muscles have gone untrained, and how the week is going. Everything is read
 * off the workout log; nothing here is stored.
 */
import { isCardioExercise } from './cardio.js'

const DAY = 86400000

/** The muscle groups an exercise can name as its primary, cardio aside. */
export const TRACKED_MUSCLES = Object.freeze([
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Glutes',
  'Core',
])

/** A week without direct work is where a muscle starts losing ground. */
export const STALE_AFTER_DAYS = 7

function startOfDay(value) {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

/** Whole calendar days from `then` to `now`: yesterday at 23:00 is 1. */
export function daysSince(then, now = Date.now()) {
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(then)) / DAY))
}

export function agoLabel(days) {
  if (days == null) return 'Never'
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 21) return days + ' days ago'
  if (days < 60) return Math.round(days / 7) + ' weeks ago'
  return Math.round(days / 30) + ' months ago'
}

const sameName = (left, right) =>
  typeof left === 'string' && typeof right === 'string' && left.trim().toLowerCase() === right.trim().toLowerCase()

/** Workouts run from a routine, newest first. Older logs only carry the name. */
export function routineWorkouts(routine, workouts) {
  return workouts.filter(
    (workout) => workout.sourceRoutineId === routine.id || (!workout.sourceRoutineId && sameName(workout.name, routine.name)),
  )
}

/**
 * Routines in the order they're due: the one done longest ago first, then
 * the ones never done, in the order they were saved. A rotation (push, pull,
 * legs) falls out of this without being declared.
 *
 * @returns {Array<{ routine: object, lastAt: string | null, days: number | null, minutes: number | null }>}
 */
export function rankRoutines(routines, workouts, now = Date.now()) {
  const ranked = routines
    .filter((routine) => routine.exerciseIds?.length)
    .map((routine, index) => {
      const done = routineWorkouts(routine, workouts)
      const timed = done.slice(0, 5).filter((workout) => workout.durationSeconds > 0)
      return {
        routine,
        index,
        lastAt: done[0]?.startedAt || null,
        days: done[0] ? daysSince(done[0].startedAt, now) : null,
        minutes: timed.length
          ? Math.round(timed.reduce((total, workout) => total + workout.durationSeconds, 0) / timed.length / 60)
          : null,
      }
    })
  return ranked
    .sort((left, right) => {
      if (left.lastAt && right.lastAt) return Date.parse(left.lastAt) - Date.parse(right.lastAt)
      if (left.lastAt) return -1
      if (right.lastAt) return 1
      return left.index - right.index
    })
    .map(({ index: _index, ...entry }) => entry)
}

export const folderOf = (routine) => routine.folder?.trim() || 'Unfiled'

/**
 * The folder you're training from. Folders are how routines are grouped, so a
 * rotation is just a folder: the one you picked, or else the folder of the
 * routine you ran most recently. Routines in other folders are one-offs, and
 * never come up as next.
 *
 * @returns {{ folder: string | null, picked: boolean, folders: string[], rotation: object[], others: object[] }}
 */
export function splitRotation(routines, workouts, picked = null) {
  const usable = routines.filter((routine) => routine.exerciseIds?.length)
  const folders = [...new Set(usable.map(folderOf))]
  let folder = picked && folders.includes(picked) ? picked : null
  if (!folder) {
    // Workouts are newest first; the first one that came from a routine decides.
    for (const workout of workouts) {
      const source = usable.find((routine) => routineWorkouts(routine, [workout]).length)
      if (source) {
        folder = folderOf(source)
        break
      }
    }
  }
  folder ||= folders[0] || null
  return {
    folder,
    picked: Boolean(picked && folder === picked),
    folders,
    rotation: usable.filter((routine) => folderOf(routine) === folder),
    others: usable.filter((routine) => folderOf(routine) !== folder),
  }
}

const workingSets = (item) =>
  (item.sets || []).filter((set) => set.completed && set.type !== 'warmup').length

/** Windows the home screen can look back over; `null` days means all time. */
export const MUSCLE_RANGES = Object.freeze([
  { id: 'week', label: '7d', days: 7, column: 'Sets, 7 days' },
  { id: 'month', label: 'Month', days: 30, column: 'Sets, 30 days' },
  { id: 'all', label: 'All', days: null, column: 'Sets, all time' },
])

const rangeStart = (days, now) => (days == null ? -Infinity : startOfDay(now) - (days - 1) * DAY)

/**
 * Working sets per primary muscle group inside the window, cardio aside.
 * Unlike muscleRecency this keeps every group (Calves, Forearms, Traps…), so
 * the body map can light up whatever was trained.
 *
 * @returns {Map<string, number>}
 */
export function muscleVolume(workouts, exerciseMap, days = 7, now = Date.now()) {
  const start = rangeStart(days, now)
  const volume = new Map()
  workouts.forEach((workout) => {
    if (Date.parse(workout.startedAt) < start) return
    workout.exercises?.forEach((item) => {
      const exercise = exerciseMap.get(item.exerciseId)
      if (!exercise?.primaryMuscle || isCardioExercise(exercise)) return
      const sets = workingSets(item)
      if (sets) volume.set(exercise.primaryMuscle, (volume.get(exercise.primaryMuscle) || 0) + sets)
    })
  })
  return volume
}

/**
 * Per muscle: when it last had direct work and how many working sets it got
 * in the window (seven days unless told otherwise). Only the primary muscle
 * counts — a bench press isn't triceps training, and counting assists would
 * hide exactly the gaps this is meant to show. Most neglected first.
 *
 * @returns {Array<{ muscle: string, lastAt: string | null, days: number | null, sets: number, stale: boolean }>}
 */
export function muscleRecency(workouts, exerciseMap, now = Date.now(), rangeDays = 7) {
  const stats = new Map(TRACKED_MUSCLES.map((muscle) => [muscle, { muscle, lastAt: null, sets: 0 }]))
  const start = rangeStart(rangeDays, now)
  workouts.forEach((workout) => {
    const at = Date.parse(workout.startedAt)
    workout.exercises?.forEach((item) => {
      const exercise = exerciseMap.get(item.exerciseId)
      const entry = stats.get(exercise?.primaryMuscle)
      if (!entry || isCardioExercise(exercise)) return
      const sets = workingSets(item)
      if (!sets) return
      if (!entry.lastAt || at > Date.parse(entry.lastAt)) entry.lastAt = workout.startedAt
      if (at >= start) entry.sets += sets
    })
  })
  return [...stats.values()]
    .map((entry) => {
      const days = entry.lastAt ? daysSince(entry.lastAt, now) : null
      return { ...entry, days, stale: days == null || days >= STALE_AFTER_DAYS }
    })
    // Never trained ties at Infinity (NaN), and falls through to fewest sets.
    .sort((left, right) => (right.days ?? Infinity) - (left.days ?? Infinity) || left.sets - right.sets)
}

/**
 * Sessions in the last seven days, one flag per day (oldest first), and the
 * weekly average over the four weeks before — "usually" only once there's a
 * month of history to say it from.
 */
export function weekSummary(workouts, now = Date.now()) {
  const today = startOfDay(now)
  const weekStart = today - 6 * DAY
  const week = workouts.filter((workout) => Date.parse(workout.startedAt) >= weekStart)
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = weekStart + index * DAY
    return {
      date: new Date(day),
      trained: week.some((workout) => startOfDay(workout.startedAt) === day),
    }
  })
  const priorStart = weekStart - 28 * DAY
  const prior = workouts.filter((workout) => {
    const at = Date.parse(workout.startedAt)
    return at >= priorStart && at < weekStart
  })
  const oldest = workouts.at(-1)
  const hasMonth = oldest && Date.parse(oldest.startedAt) < weekStart - 21 * DAY
  return {
    sessions: week.length,
    sets: week.reduce((total, workout) => total + (workout.exercises || []).reduce((sum, item) => sum + workingSets(item), 0), 0),
    usual: hasMonth ? Math.round((prior.length / 4) * 10) / 10 : null,
    days,
  }
}

const estimate = (set) => Number(set.weight) * (1 + Number(set.reps) / 30)

/**
 * Lifts whose best estimated one-rep max came in the last `windowDays`, and
 * beat a best from before it. A first log is a baseline, not a record.
 */
export function recentRecords(workouts, exerciseMap, now = Date.now(), windowDays = 30) {
  const since = startOfDay(now) - (windowDays - 1) * DAY
  const best = new Map()
  // Oldest first, so "before" is settled by the time the window starts.
  for (const workout of [...workouts].reverse()) {
    const inWindow = Date.parse(workout.startedAt) >= since
    workout.exercises?.forEach((item) => {
      if (isCardioExercise(exerciseMap.get(item.exerciseId))) return
      item.sets?.forEach((set) => {
        if (!set.completed || set.type === 'warmup' || !(Number(set.weight) > 0) || !(Number(set.reps) > 0)) return
        const value = estimate(set)
        const entry = best.get(item.exerciseId) || { before: 0, top: null }
        if (!inWindow) {
          entry.before = Math.max(entry.before, value)
        } else if (!entry.top || value > entry.top.value) {
          entry.top = { value, weight: Number(set.weight), reps: Number(set.reps), at: workout.startedAt }
        }
        best.set(item.exerciseId, entry)
      })
    })
  }
  return [...best.entries()]
    .filter(([, entry]) => entry.top && entry.before > 0 && entry.top.value > entry.before)
    .map(([exerciseId, entry]) => ({ exerciseId, ...entry.top, gain: entry.top.value / entry.before - 1 }))
    .sort((left, right) => Date.parse(right.at) - Date.parse(left.at))
}
