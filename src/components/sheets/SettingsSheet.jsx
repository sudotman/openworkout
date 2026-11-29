import {
  Check,
  ChevronRight,
  Download,
  FileJson,
  Trash2,
  Upload,
} from 'lucide-react'
import { useState } from 'react'
import { normalizeTheme, THEMES } from '../../data/themes.js'
import { formatDate } from '../../lib/format.js'
import { SheetHeading } from './Sheet.jsx'

export function SettingsSheet({
  settings,
  workoutCount,
  changeUnit,
  changeDistanceUnit,
  changeTheme,
  changeRest,
  changeKeepAwake,
  changeTimerSound,
  canInstall,
  installApp,
  exportData,
  exportCsv,
  triggerImport,
  resetData,
}) {
  const [resetArmed, setResetArmed] = useState(false)
  return (
    <div className="sheet-content settings-sheet">
      <SheetHeading title="Settings" />

      <section className="setting-section theme-setting">
        <div className="setting-label">
          <div><span>App theme</span></div>
        </div>
        <div className="theme-picker" role="radiogroup" aria-label="App theme">
          {THEMES.map((theme) => {
            const selected = normalizeTheme(settings.theme) === theme.id
            return (
              <button
                key={theme.id}
                type="button"
                className={'theme-option ' + (selected ? 'is-active' : '')}
                onClick={() => changeTheme(theme.id)}
                role="radio"
                aria-checked={selected}
              >
                <span className="theme-option-preview" aria-hidden="true">
                  {theme.swatches.map((swatch, index) => (
                    <i key={swatch} style={{ background: swatch, '--swatch-index': index }} />
                  ))}
                </span>
                <span className="theme-option-copy">
                  <strong>{theme.name}</strong>
                </span>
                <span className="theme-option-check" aria-hidden="true">
                  {selected && <Check size={13} strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="setting-section">
        <div className="setting-label">
          <div><span>Weight unit</span></div>
          <small>Existing logs are converted automatically.</small>
        </div>
        <div className="segmented-control">
          {['kg', 'lb'].map((unit) => (
            <button
              key={unit}
              className={settings.unit === unit ? 'is-active' : ''}
              onClick={() => changeUnit(unit)}
            >
              {unit}
            </button>
          ))}
        </div>
      </section>

      <section className="setting-section">
        <div className="setting-label">
          <div><span>Running distance</span></div>
        </div>
        <div className="segmented-control">
          {['km', 'mi'].map((distanceUnit) => (
            <button
              key={distanceUnit}
              className={(settings.distanceUnit || 'km') === distanceUnit ? 'is-active' : ''}
              onClick={() => changeDistanceUnit(distanceUnit)}
            >
              {distanceUnit}
            </button>
          ))}
        </div>
      </section>

      <section className="setting-section setting-toggle-row">
        <div className="setting-label">
          <div><span>Keep screen awake</span></div>
        </div>
        <button
          className={'toggle-switch ' + (settings.keepAwake ? 'is-active' : '')}
          onClick={() => changeKeepAwake(!settings.keepAwake)}
          role="switch"
          aria-checked={Boolean(settings.keepAwake)}
        >
          <span />
        </button>
      </section>

      <section className="setting-section">
        <div className="setting-label">
          <div><span>Rest timer</span></div>
        </div>
        <div className="rest-options">
          {[60, 90, 120, 180].map((seconds) => (
            <button
              key={seconds}
              className={settings.restSeconds === seconds ? 'is-active' : ''}
              onClick={() => changeRest(seconds)}
            >
              {seconds < 120 ? seconds + 's' : seconds / 60 + 'm'}
            </button>
          ))}
        </div>
      </section>

      <section className="setting-section setting-toggle-row">
        <div className="setting-label">
          <div><span>Timer sound</span></div>
        </div>
        <button
          className={'toggle-switch ' + (settings.timerSound ? 'is-active' : '')}
          onClick={() => changeTimerSound(!settings.timerSound)}
          role="switch"
          aria-checked={Boolean(settings.timerSound)}
        >
          <span />
        </button>
      </section>

      {canInstall && (
        <section className="data-section">
          <div className="setting-label">
            <div><span>Install app</span></div>
          </div>
          <button className="button button--dark button--wide install-button" onClick={installApp}>
            <Download size={17} /> Add to this device
          </button>
        </section>
      )}

      <section className="data-section">
        <div className="setting-label">
          <div><span>Data</span></div>
          <small>{workoutCount} workouts stored on this device.</small>
        </div>
        <div className="data-actions">
          <button onClick={exportData}>
            <span><Download size={18} /></span>
            <div>
              <strong>Export backup</strong>
              <small>
                {settings.lastBackupAt
                  ? 'Last exported ' + formatDate(settings.lastBackupAt, { day: 'numeric', month: 'short', year: 'numeric' })
                  : 'Never exported'}
              </small>
            </div>
            <ChevronRight size={18} />
          </button>
          <button onClick={exportCsv}>
            <span><FileJson size={18} /></span>
            <div><strong>Export workout CSV</strong></div>
            <ChevronRight size={18} />
          </button>
          <button onClick={triggerImport}>
            <span><Upload size={18} /></span>
            <div><strong>Import backup</strong><small>Replaces everything on this device</small></div>
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      {!resetArmed ? (
        <button className="reset-link" onClick={() => setResetArmed(true)}>
          <Trash2 size={16} /> Reset local data
        </button>
      ) : (
        <div className="reset-confirm">
          <p>Reset all workouts and restore the starter data?</p>
          <div>
            <button onClick={() => setResetArmed(false)}>Cancel</button>
            <button onClick={resetData}>Yes, reset</button>
          </div>
        </div>
      )}
    </div>
  )
}
