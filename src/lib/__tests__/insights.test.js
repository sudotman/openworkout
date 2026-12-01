import { describe, expect, it } from 'vitest'
import { agoLabel, daysSince, muscleRecency, muscleVolume, rankRoutines, recentRecords, splitRotation, weekSummary } from '../insights.js'

const NOW = new Date('2026-11-30T10:00:00').getTime()
const daysAgo = (days, hour = 18) => {
  const date = new Date(NOW)
  date.setDate(date.getDate() - days)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}
const set = (weight, reps, extra = {}) => ({ weight, reps, completed: true, type: 'normal', ...extra })
const workout = (days, exercises, extra = {}) => ({
  id: 'w' + days + (extra.name || ''),
  name: 'Workout',
  startedAt: daysAgo(days),
  durationSeconds: 3000,
  exercises: exercises.map(([exerciseId, sets]) => ({ exerciseId, sets })),
  ...extra,
})
const exerciseMap = new Map([
  ['bench', { id: 'bench', primaryMuscle: 'Chest', secondaryMuscles: ['Triceps'] }],
  ['squat', { id: 'squat', primaryMuscle: 'Legs' }],
  ['curl', { id: 'curl', primaryMuscle: 'Biceps' }],
  ['run', { id: 'run', primaryMuscle: 'Full Body/Cardio', secondaryMuscles: ['Legs'], trackingType: 'cardio' }],
])

describe('daysSince', () => {
  it('counts calendar days, not 24-hour spans', () => {
    expect(daysSince(daysAgo(1, 23), NOW)).toBe(1)
    expect(daysSince(daysAgo(0, 1), NOW)).toBe(0)
  })

  it('labels', () => {
    expect([null, 0, 1, 9, 30, 90].map(agoLabel)).toEqual(['Never', 'Today', 'Yesterday', '9 days ago', '4 weeks ago', '3 months ago'])
  })
})

describe('rankRoutines', () => {
  const routines = [
    { id: 'r-push', name: 'Push', exerciseIds: ['bench'] },
    { id: 'r-legs', name: 'Legs', exerciseIds: ['squat'] },
    { id: 'r-new', name: 'New', exerciseIds: ['curl'] },
    { id: 'r-empty', name: 'Empty', exerciseIds: [] },
  ]

  it('puts the routine done longest ago first, never-done after, empty ones out', () => {
    const workouts = [
      workout(1, [], { sourceRoutineId: 'r-push' }),
      workout(4, [], { name: 'legs' }),
    ]
    const ranked = rankRoutines(routines, workouts, NOW)
    expect(ranked.map((entry) => entry.routine.id)).toEqual(['r-legs', 'r-push', 'r-new'])
    expect(ranked[0]).toMatchObject({ days: 4, minutes: 50 })
    expect(ranked[2]).toMatchObject({ days: null, lastAt: null, minutes: null })
  })

  it("doesn't match by name when the workout came from another routine", () => {
    const ranked = rankRoutines(routines, [workout(2, [], { name: 'Legs', sourceRoutineId: 'r-push' })], NOW)
    expect(ranked.find((entry) => entry.routine.id === 'r-legs').days).toBeNull()
  })
})

describe('muscleRecency', () => {
  const workouts = [
    workout(2, [['bench', [set(60, 8), set(60, 8), set(40, 10, { type: 'warmup' })]]]),
    workout(10, [['squat', [set(100, 5)]], ['run', [set(0, 0)]]]),
    workout(3, [['curl', [set(10, 10, { completed: false })]]]),
  ]
  const result = muscleRecency(workouts, exerciseMap, NOW)
  const byMuscle = Object.fromEntries(result.map((entry) => [entry.muscle, entry]))

  it('counts only completed working sets on the primary muscle', () => {
    expect(byMuscle.Chest).toMatchObject({ days: 2, sets: 2, stale: false })
    expect(byMuscle.Triceps).toMatchObject({ days: null, stale: true })
    expect(byMuscle.Biceps.days).toBeNull()
  })

  it('leaves cardio out and marks a muscle stale after a week', () => {
    expect(byMuscle.Legs).toMatchObject({ days: 10, sets: 0, stale: true })
  })

  it('counts sets over a longer window when asked', () => {
    const month = Object.fromEntries(muscleRecency(workouts, exerciseMap, NOW, 30).map((entry) => [entry.muscle, entry]))
    expect(month.Legs.sets).toBe(1)
    expect(month.Chest.sets).toBe(2)
  })

  it('lists never-trained first, then longest since', () => {
    expect(result.at(-1).muscle).toBe('Chest')
    expect(result.findIndex((entry) => entry.muscle === 'Legs')).toBe(result.length - 2)
  })
})

describe('weekSummary', () => {
  it('flags trained days and holds off on "usually" without a month of history', () => {
    const summary = weekSummary([workout(0, [['bench', [set(60, 8)]]]), workout(6, [])], NOW)
    expect(summary.sessions).toBe(2)
    expect(summary.sets).toBe(1)
    expect(summary.days.map((day) => day.trained)).toEqual([true, false, false, false, false, false, true])
    expect(summary.usual).toBeNull()
  })

  it('averages the four weeks before', () => {
    const history = [workout(1, []), ...[8, 10, 15, 20, 22, 33].map((days) => workout(days, []))]
    expect(weekSummary(history, NOW).usual).toBe(1.5)
  })
})

describe('recentRecords', () => {
  it('reports a lift that beat its earlier best, not a first log', () => {
    const workouts = [
      workout(3, [['bench', [set(80, 5)]], ['curl', [set(20, 10)]]]),
      workout(40, [['bench', [set(75, 5)]]]),
    ]
    const records = recentRecords(workouts, exerciseMap, NOW)
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({ exerciseId: 'bench', weight: 80, reps: 5 })
  })
})

describe('splitRotation', () => {
  const routines = [
    { id: 'r-push', name: 'Push', folder: 'PPL', exerciseIds: ['bench'] },
    { id: 'r-legs', name: 'Legs', folder: 'PPL', exerciseIds: ['squat'] },
    { id: 'r-hotel', name: 'Hotel gym', folder: 'Travel', exerciseIds: ['curl'] },
    { id: 'r-loose', name: 'Arms', exerciseIds: ['curl'] },
  ]

  it('follows the folder of the routine run last', () => {
    const split = splitRotation(routines, [workout(1, [], { sourceRoutineId: 'r-hotel' }), workout(3, [], { sourceRoutineId: 'r-push' })])
    expect(split.folder).toBe('Travel')
    expect(split.picked).toBe(false)
    expect(split.others.map((routine) => routine.id)).toEqual(['r-push', 'r-legs', 'r-loose'])
  })

  it('keeps a picked folder, and ignores one that no longer exists', () => {
    const workouts = [workout(1, [], { sourceRoutineId: 'r-hotel' })]
    expect(splitRotation(routines, workouts, 'PPL')).toMatchObject({ folder: 'PPL', picked: true })
    expect(splitRotation(routines, workouts, 'Gone')).toMatchObject({ folder: 'Travel', picked: false })
  })

  it('falls back to the first folder, and files loose routines as Unfiled', () => {
    expect(splitRotation(routines, []).folder).toBe('PPL')
    expect(splitRotation(routines, [], 'Unfiled').rotation.map((routine) => routine.id)).toEqual(['r-loose'])
  })
})

describe('muscleVolume', () => {
  const workouts = [
    workout(2, [['bench', [set(60, 8), set(60, 8)]]]),
    workout(20, [['squat', [set(100, 5)]], ['run', [set(0, 0)]]]),
    workout(90, [['curl', [set(10, 10)]]]),
  ]

  it('sums primary-muscle working sets inside the window, cardio aside', () => {
    expect(Object.fromEntries(muscleVolume(workouts, exerciseMap, 7, NOW))).toEqual({ Chest: 2 })
    expect(Object.fromEntries(muscleVolume(workouts, exerciseMap, 30, NOW))).toEqual({ Chest: 2, Legs: 1 })
    expect(Object.fromEntries(muscleVolume(workouts, exerciseMap, null, NOW))).toEqual({ Chest: 2, Legs: 1, Biceps: 1 })
  })
})
