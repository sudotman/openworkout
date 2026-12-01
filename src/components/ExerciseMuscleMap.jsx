import { useMemo } from 'react'
import { motion } from 'motion/react'
import Body from 'react-muscle-highlighter'
import '../muscle-map.css'

const GROUP_TO_SLUGS = {
  Back: ['upper-back', 'lower-back', 'trapezius'],
  Biceps: ['biceps'],
  Calves: ['calves'],
  Chest: ['chest'],
  Core: ['abs', 'obliques', 'lower-back'],
  Forearms: ['forearm'],
  'Full Body/Cardio': [
    'chest',
    'deltoids',
    'upper-back',
    'abs',
    'gluteal',
    'quadriceps',
    'hamstring',
    'calves',
  ],
  Glutes: ['gluteal'],
  'Hip Flexors': ['quadriceps', 'abs'],
  Legs: ['quadriceps', 'hamstring', 'calves', 'adductors', 'tibialis'],
  Shoulders: ['deltoids'],
  Traps: ['trapezius'],
  Triceps: ['triceps'],
  'Upper Back': ['upper-back', 'trapezius'],
}

export function slugsFor(groups) {
  return [...new Set(groups.flatMap((group) => GROUP_TO_SLUGS[group] || []))]
}

function createMuscleData(exercise) {
  const primary = slugsFor([exercise.primaryMuscle])
  const primarySet = new Set(primary)
  const secondary = slugsFor(exercise.secondaryMuscles || []).filter((slug) => !primarySet.has(slug))

  return [
    ...secondary.map((slug) => ({ slug, intensity: 1 })),
    ...primary.map((slug) => ({ slug, intensity: 2 })),
  ]
}

function Figure({ side, data, colors = ['var(--muscle-secondary)', 'var(--accent)'] }) {
  return (
    <figure className="muscle-map-figure" aria-label={side}>
      <div aria-hidden="true">
        <Body
          data={data}
          side={side}
          gender="male"
          colors={colors}
          defaultFill="var(--muscle-body)"
          defaultStroke="var(--muscle-stroke)"
          defaultStrokeWidth={1.4}
          border="var(--muscle-border)"
        />
      </div>
    </figure>
  )
}

export default function ExerciseMuscleMap({ exercise }) {
  const data = useMemo(() => createMuscleData(exercise), [exercise])
  const secondaryLabel = exercise.secondaryMuscles?.length
    ? exercise.secondaryMuscles.join(', ')
    : 'None listed'

  return (
    <motion.section
      className="muscle-map"
      aria-labelledby={'muscle-map-' + exercise.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="muscle-map-head">
        <h3 id={'muscle-map-' + exercise.id}>Muscles worked</h3>
      </header>

      <div className="muscle-map-body">
        <div className="muscle-map-figures">
          <Figure side="front" data={data} />
          <Figure side="back" data={data} />
        </div>

        <div className="muscle-map-key">
          <div>
            <i className="muscle-map-swatch muscle-map-swatch--primary" />
            <span>Primary</span>
            <strong>{exercise.primaryMuscle}</strong>
          </div>
          <div>
            <i className="muscle-map-swatch muscle-map-swatch--secondary" />
            <span>Assists</span>
            <strong>{secondaryLabel}</strong>
          </div>
        </div>
      </div>
    </motion.section>
  )
}

const VOLUME_COLORS = ['var(--muscle-low)', 'var(--muscle-secondary)', 'var(--accent)']

/**
 * Sets per muscle group → three heat levels relative to the busiest muscle.
 * A slug shared by two groups (lower back: Back and Core) takes their sum.
 */
function createVolumeData(volume) {
  const perSlug = new Map()
  volume.forEach((sets, group) => {
    slugsFor([group]).forEach((slug) => perSlug.set(slug, (perSlug.get(slug) || 0) + sets))
  })
  const max = Math.max(0, ...perSlug.values())
  return [...perSlug].map(([slug, sets]) => ({
    slug,
    intensity: sets / max > 2 / 3 ? 3 : sets / max > 1 / 3 ? 2 : 1,
  }))
}

/** Front and back figures shaded by how much each muscle was trained. */
export function MuscleVolumeMap({ volume, label }) {
  const data = useMemo(() => createVolumeData(volume), [volume])
  return (
    <div className="muscle-map muscle-map--volume" role="img" aria-label={label}>
      <div className="muscle-map-figures">
        <Figure side="front" data={data} colors={VOLUME_COLORS} />
        <Figure side="back" data={data} colors={VOLUME_COLORS} />
      </div>
      <div className="muscle-map-scale" aria-hidden="true">
        <span>Fewer sets</span>
        <i className="muscle-map-swatch muscle-map-swatch--low" />
        <i className="muscle-map-swatch muscle-map-swatch--secondary" />
        <i className="muscle-map-swatch muscle-map-swatch--primary" />
        <span>More</span>
      </div>
    </div>
  )
}
