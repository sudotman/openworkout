import { Download, Play, Plus } from 'lucide-react'
import { formatDate } from '../lib/format.js'
import { agoLabel, muscleRecency, rankRoutines, recentRecords, weekSummary } from '../lib/insights.js'
import { formatLoad } from '../lib/base-weight.js'

const HERO_EXERCISES = 6

function prescriptionLabel(prescription) {
  if (!prescription?.sets) return ''
  const { sets, minReps, maxReps } = prescription
  if (minReps && maxReps) return sets + ' × ' + (minReps === maxReps ? minReps : minReps + '–' + maxReps)
  return sets + (sets === 1 ? ' set' : ' sets')
}

function lastDoneLabel(entry) {
  if (entry.days == null) return 'Not done yet'
  return entry.days < 2 ? agoLabel(entry.days) : 'Last done ' + agoLabel(entry.days).toLowerCase()
}

export function TrainView({ workouts, routines, unit, exerciseMap, hasStarterData, clearStarterData, startWorkout, backupReminder, exportBackup, snoozeBackupReminder }) {
  const ranked = rankRoutines(routines, workouts)
  const [next, ...rest] = ranked
  const muscles = muscleRecency(workouts, exerciseMap)
  const week = weekSummary(workouts)
  const records = recentRecords(workouts, exerciseMap).slice(0, 4)
  const hasHistory = workouts.length > 0
  const exerciseName = (id) => exerciseMap.get(id)?.name || 'Exercise'

  return (
    <div className="home content-width">
      {hasStarterData && (
        <div className="home-notice">
          <p>You’re looking at sample data. Clear it before logging your first session.</p>
          <button onClick={clearStarterData}>Clear</button>
        </div>
      )}

      {backupReminder && (
        <div className="home-notice">
          <p>{backupReminder}. Your log is only stored in this browser.</p>
          <span className="home-notice-actions">
            <button className="is-quiet" onClick={snoozeBackupReminder}>Later</button>
            <button onClick={exportBackup}><Download size={14} /> Back up</button>
          </span>
        </div>
      )}

      <div className="home-grid">
        <div className="home-main">
          {next ? (
            <section className="home-next" aria-labelledby="home-next-name">
              <h1 id="home-next-name">{next.routine.name}</h1>
              <p className="home-meta">
                {lastDoneLabel(next)}
                {next.minutes ? ' · about ' + next.minutes + ' min' : ''}
              </p>
              <ol className="home-next-list">
                {next.routine.exerciseIds.slice(0, HERO_EXERCISES).map((id) => (
                  <li key={id}>
                    <span>{exerciseName(id)}</span>
                    <small>{prescriptionLabel(next.routine.prescriptions?.[id])}</small>
                  </li>
                ))}
                {next.routine.exerciseIds.length > HERO_EXERCISES && (
                  <li className="home-next-more">+{next.routine.exerciseIds.length - HERO_EXERCISES} more</li>
                )}
              </ol>
              <button className="button button--accent button--large home-start" onClick={() => startWorkout(next.routine)}>
                <Play size={16} fill="currentColor" /> Start
              </button>
            </section>
          ) : (
            <section className="home-next home-next--empty">
              <h1>No routines yet</h1>
              <p className="home-meta">Start an empty workout, then save it as a routine when you finish.</p>
              <button className="button button--accent button--large home-start" onClick={() => startWorkout(null)}>
                <Play size={16} fill="currentColor" /> Empty workout
              </button>
            </section>
          )}

          {next && (
            <section className="home-section">
              <header className="home-section-head">
                <h2>Routines</h2>
                <button className="text-button" onClick={() => startWorkout(null)}>
                  <Plus size={15} /> Empty workout
                </button>
              </header>
              {rest.length > 0 && (
                <ul className="home-routines">
                  {rest.map((entry) => (
                    <li key={entry.routine.id}>
                      <button onClick={() => startWorkout(entry.routine)}>
                        <span className="home-routine-main">
                          <strong>{entry.routine.name}</strong>
                          <small>
                            {entry.days == null ? 'Not done yet' : agoLabel(entry.days)}
                            {' · '}
                            {entry.routine.exerciseIds.length}{' '}
                            {entry.routine.exerciseIds.length === 1 ? 'exercise' : 'exercises'}
                          </small>
                        </span>
                        <span className="home-routine-play" aria-hidden="true"><Play size={13} fill="currentColor" /></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        {hasHistory && (
          <div className="home-side">
            <section className="home-section">
              <header className="home-section-head">
                <h2>Muscles</h2>
              </header>
              <table className="home-muscles">
                <thead>
                  <tr>
                    <th scope="col"><span className="sr-only">Muscle</span></th>
                    <th scope="col">Last worked</th>
                    <th scope="col">Sets, 7 days</th>
                  </tr>
                </thead>
                <tbody>
                  {muscles.map((entry) => (
                    <tr key={entry.muscle} className={entry.stale ? 'is-stale' : ''}>
                      <th scope="row">{entry.muscle}</th>
                      <td>{agoLabel(entry.days)}</td>
                      <td>{entry.weekSets}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="home-section">
              <header className="home-section-head">
                <h2>Last 7 days</h2>
              </header>
              <ol className="home-days" aria-label={week.sessions + ' sessions in the last 7 days'}>
                {week.days.map((day) => (
                  <li key={day.date.toISOString()} className={day.trained ? 'is-trained' : ''}>
                    <i />
                    <span>{formatDate(day.date, { weekday: 'narrow' })}</span>
                  </li>
                ))}
              </ol>
              <p className="home-meta">
                {week.sessions} {week.sessions === 1 ? 'session' : 'sessions'} · {week.sets} working sets
                {week.usual != null && ' · usually ' + week.usual + ' a week'}
              </p>
            </section>

            {records.length > 0 && (
              <section className="home-section">
                <header className="home-section-head">
                  <h2>New records</h2>
                </header>
                <ul className="home-records">
                  {records.map((record) => (
                    <li key={record.exerciseId}>
                      <span>{exerciseName(record.exerciseId)}</span>
                      <strong>{formatLoad(record.weight)} {unit} × {record.reps}</strong>
                      <small>{formatDate(record.at, { day: 'numeric', month: 'short' })}</small>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
