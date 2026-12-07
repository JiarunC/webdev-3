import GpuComboBox from './GpuComboBox.jsx'
import { useDomClick } from '../hooks/useDomClick.js'

function renderStatusIcon(status) {
  if (status === 'correct') {
    return (
      <span className="ms-icon status-icon status-icon--correct" aria-label="Correct">
        check
      </span>
    )
  }
  if (status === 'wrong') {
    return (
      <span className="ms-icon status-icon status-icon--wrong" aria-label="Wrong">
        close
      </span>
    )
  }
  return null
}

function getChannelClass(base, status) {
  if (status === 'correct') return `${base} channel-box--correct`
  if (status === 'wrong') return `${base} channel-box--wrong`
  return base
}

export default function HardwareControls({
  gpuCatalog,
  selectedGpu,
  guessedGpuIds,
  onSelectGpu,
  memoryGb,
  onChangeMemory,
  storageGb,
  onChangeStorage,
  fieldStatus,
  phase,
  onSubmitGuess,
  onSkipPhase,
  onSkipRound,
  snarkText,
  isSnarkLoading,
  disabled,
}) {
  const clampNumber = (val, min, max) => {
    const parsed = Number(val)
    if (Number.isNaN(parsed)) return min
    return Math.min(max, Math.max(min, Math.round(parsed)))
  }

  const skipPhaseRef = useDomClick(() => {
    if (!disabled && phase < 6) {
      onSkipPhase()
    }
  })

  const skipRoundRef = useDomClick(() => {
    if (!disabled) {
      onSkipRound()
    }
  })

  const handleFormSubmit = (event) => {
    event.preventDefault()
    if (!disabled && selectedGpu) {
      onSubmitGuess()
    }
  }

  const gpuLocked = disabled || fieldStatus.gpu === 'correct'
  const memLocked = disabled || fieldStatus.memory === 'correct'
  const storageLocked = disabled || fieldStatus.storage === 'correct'

  return (
    <form className="hardware-controls-rack" onSubmit={handleFormSubmit}>
      <div className="controls-channels">
        <div className={getChannelClass('channel-box channel-box--gpu', fieldStatus.gpu)}>
          <div className="channel-label-row">
            <span className="channel-title">
              <span className="ms-icon" aria-hidden="true">developer_board</span>
              GPU
            </span>
            {renderStatusIcon(fieldStatus.gpu)}
          </div>
          <GpuComboBox
            gpuCatalog={gpuCatalog}
            selectedGpu={selectedGpu}
            guessedGpuIds={guessedGpuIds}
            onSelectGpu={onSelectGpu}
            disabled={gpuLocked}
          />
        </div>

        <div className={getChannelClass('channel-box', fieldStatus.memory)}>
          <div className="channel-label-row">
            <label htmlFor="ram-number-input" className="channel-title">
              <span className="ms-icon" aria-hidden="true">memory</span>
              RAM
            </label>
            <div className="channel-right-meta">
              <span className="channel-unit">GB</span>
              {renderStatusIcon(fieldStatus.memory)}
            </div>
          </div>
          <div className="fader-row">
            <input
              type="range"
              className="hardware-slider"
              min="1"
              max="64"
              step="1"
              value={memoryGb}
              onChange={(e) => onChangeMemory(Number(e.target.value))}
              disabled={memLocked}
              aria-label="Memory GB"
            />
            <input
              id="ram-number-input"
              type="number"
              className="hardware-num-input"
              min="1"
              max="64"
              value={memoryGb}
              onChange={(e) =>
                onChangeMemory(clampNumber(e.target.value, 1, 64))
              }
              disabled={memLocked}
            />
          </div>
        </div>

        <div className={getChannelClass('channel-box', fieldStatus.storage)}>
          <div className="channel-label-row">
            <label htmlFor="storage-number-input" className="channel-title">
              <span className="ms-icon" aria-hidden="true">hard_drive</span>
              DISK
            </label>
            <div className="channel-right-meta">
              <span className="channel-unit">GB</span>
              {renderStatusIcon(fieldStatus.storage)}
            </div>
          </div>
          <div className="fader-row">
            <input
              type="range"
              className="hardware-slider"
              min="1"
              max="250"
              step="1"
              value={storageGb}
              onChange={(e) => onChangeStorage(Number(e.target.value))}
              disabled={storageLocked}
              aria-label="Storage GB"
            />
            <input
              id="storage-number-input"
              type="number"
              className="hardware-num-input"
              min="1"
              max="250"
              value={storageGb}
              onChange={(e) =>
                onChangeStorage(clampNumber(e.target.value, 1, 250))
              }
              disabled={storageLocked}
            />
          </div>
        </div>
      </div>

      <div className="guess-action-deck">
        <button
          type="submit"
          className="guess-submit-btn"
          disabled={disabled || !selectedGpu}
        >
          GUESS
        </button>

        <button
          type="button"
          ref={skipPhaseRef}
          className="secondary-action-btn"
          disabled={disabled || phase >= 6}
          title="Skip Phase"
          aria-label="Skip Phase"
        >
          <span className="ms-icon" aria-hidden="true">skip_next</span>
          <span>PHASE</span>
        </button>

        <button
          type="button"
          ref={skipRoundRef}
          className="secondary-action-btn"
          disabled={disabled}
          title="Skip Round"
          aria-label="Skip Round"
        >
          <span className="ms-icon" aria-hidden="true">fast_forward</span>
          <span>ROUND</span>
        </button>

        <div className="snark-readout-box" aria-live="polite">
          {(isSnarkLoading || snarkText) && (
            <>
              <span className="ms-icon snark-icon" aria-hidden="true">
                smart_toy
              </span>
              <span className="snark-message">
                {isSnarkLoading ? '...' : snarkText}
              </span>
            </>
          )}
        </div>
      </div>
    </form>
  )
}
