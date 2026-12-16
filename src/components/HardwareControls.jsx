import { useState } from 'react'
import GpuComboBox from './GpuComboBox.jsx'
import { useDomClick } from '../hooks/useDomClick.js'
import { BINARY_CHANNEL_LABELS } from '../utils/scoring.js'

const RAM_FULL_MIN = 1
const RAM_FULL_MAX = 64
const DISK_FULL_MIN = 1
const DISK_FULL_MAX = 250

function getChannelClass(base, status) {
  if (status === 'correct') return `${base} channel-box--correct`
  if (status === 'wrong') return `${base} channel-box--wrong`
  return base
}

function getTrackShellClass(minBound, maxBound, fullMin, fullMax) {
  let cls = 'fader-track-shell'
  if (minBound > fullMin) cls += ' fader-track-shell--low-disabled'
  if (maxBound < fullMax) cls += ' fader-track-shell--high-disabled'
  return cls
}

function formatRangeUnit(minBound, maxBound, fullMin, fullMax) {
  if (minBound <= fullMin && maxBound >= fullMax) return 'GB'
  if (minBound === maxBound) return `${minBound} GB`
  return `${minBound}-${maxBound} GB`
}

export default function HardwareControls({
  gpuCatalog,
  selectedGpu,
  disabledGpuIds,
  onSelectGpu,
  memoryGb,
  ramBounds = { min: RAM_FULL_MIN, max: RAM_FULL_MAX },
  onChangeMemory,
  storageGb,
  diskBounds = { min: DISK_FULL_MIN, max: DISK_FULL_MAX },
  onChangeStorage,
  fieldStatus,
  phase,
  onSubmitGuess,
  onSkipPhase,
  onSkipRound,
  snarkText,
  isSnarkLoading,
  binaryLabels = false,
  disabled,
}) {
  const [ramDraft, setRamDraft] = useState(null)
  const [diskDraft, setDiskDraft] = useState(null)

  const clampNumber = (val, min, max) => {
    const parsed = Number(val)
    if (Number.isNaN(parsed)) return min
    return Math.min(max, Math.max(min, Math.round(parsed)))
  }

  const ramMin = ramBounds.min
  const ramMax = ramBounds.max
  const diskMin = diskBounds.min
  const diskMax = diskBounds.max

  const gpuLocked = disabled || fieldStatus.gpu === 'correct'
  const memLocked = disabled || fieldStatus.memory === 'correct'
  const storageLocked = disabled || fieldStatus.storage === 'correct'

  const ramUpDisabled = memLocked || memoryGb >= ramMax
  const ramDownDisabled = memLocked || memoryGb <= ramMin
  const diskUpDisabled = storageLocked || storageGb >= diskMax
  const diskDownDisabled = storageLocked || storageGb <= diskMin

  const ramUpRef = useDomClick(() => {
    if (!ramUpDisabled) {
      setRamDraft(null)
      onChangeMemory(clampNumber(memoryGb + 1, ramMin, ramMax))
    }
  })

  const ramDownRef = useDomClick(() => {
    if (!ramDownDisabled) {
      setRamDraft(null)
      onChangeMemory(clampNumber(memoryGb - 1, ramMin, ramMax))
    }
  })

  const diskUpRef = useDomClick(() => {
    if (!diskUpDisabled) {
      setDiskDraft(null)
      onChangeStorage(clampNumber(storageGb + 1, diskMin, diskMax))
    }
  })

  const diskDownRef = useDomClick(() => {
    if (!diskDownDisabled) {
      setDiskDraft(null)
      onChangeStorage(clampNumber(storageGb - 1, diskMin, diskMax))
    }
  })

  const skipPhaseRef = useDomClick(() => {
    if (!disabled && phase < 6) {
      setRamDraft(null)
      setDiskDraft(null)
      onSkipPhase()
    }
  })

  const skipRoundRef = useDomClick(() => {
    if (!disabled) {
      setRamDraft(null)
      setDiskDraft(null)
      onSkipRound()
    }
  })

  const handleRamSliderChange = (event) => {
    setRamDraft(null)
    onChangeMemory(clampNumber(event.target.value, ramMin, ramMax))
  }

  const handleDiskSliderChange = (event) => {
    setDiskDraft(null)
    onChangeStorage(clampNumber(event.target.value, diskMin, diskMax))
  }

  const handleRamInputChange = (event) => {
    const raw = event.target.value
    setRamDraft(raw)
    if (raw !== '') {
      const parsed = Math.round(Number(raw))
      if (!Number.isNaN(parsed) && parsed >= ramMin && parsed <= ramMax) {
        onChangeMemory(parsed)
      }
    }
  }

  const commitRamDraft = () => {
    if (ramDraft !== null) {
      const next =
        ramDraft.trim() === ''
          ? clampNumber(memoryGb, ramMin, ramMax)
          : clampNumber(ramDraft, ramMin, ramMax)
      onChangeMemory(next)
      setRamDraft(null)
    }
  }

  const handleRamInputBlur = () => {
    commitRamDraft()
  }

  const handleRamInputKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitRamDraft()
      event.currentTarget.blur()
    }
  }

  const handleDiskInputChange = (event) => {
    const raw = event.target.value
    setDiskDraft(raw)
    if (raw !== '') {
      const parsed = Math.round(Number(raw))
      if (!Number.isNaN(parsed) && parsed >= diskMin && parsed <= diskMax) {
        onChangeStorage(parsed)
      }
    }
  }

  const commitDiskDraft = () => {
    if (diskDraft !== null) {
      const next =
        diskDraft.trim() === ''
          ? clampNumber(storageGb, diskMin, diskMax)
          : clampNumber(diskDraft, diskMin, diskMax)
      onChangeStorage(next)
      setDiskDraft(null)
    }
  }

  const handleDiskInputBlur = () => {
    commitDiskDraft()
  }

  const handleDiskInputKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitDiskDraft()
      event.currentTarget.blur()
    }
  }

  const handleFormSubmit = (event) => {
    event.preventDefault()
    if (disabled || !selectedGpu) return

    const finalRam =
      ramDraft !== null && ramDraft.trim() !== ''
        ? clampNumber(ramDraft, ramMin, ramMax)
        : clampNumber(memoryGb, ramMin, ramMax)

    const finalDisk =
      diskDraft !== null && diskDraft.trim() !== ''
        ? clampNumber(diskDraft, diskMin, diskMax)
        : clampNumber(storageGb, diskMin, diskMax)

    setRamDraft(null)
    setDiskDraft(null)
    onChangeMemory(finalRam)
    onChangeStorage(finalDisk)
    onSubmitGuess(finalRam, finalDisk)
  }

  // Compute SVG coordinates (0..1000) for disabled low/high track regions
  const ramLowWidth =
    ((ramMin - RAM_FULL_MIN) / (RAM_FULL_MAX - RAM_FULL_MIN)) * 1000
  const ramHighStart =
    ((ramMax - RAM_FULL_MIN) / (RAM_FULL_MAX - RAM_FULL_MIN)) * 1000
  const ramHighWidth = Math.max(0, 1000 - ramHighStart)

  const diskLowWidth =
    ((diskMin - DISK_FULL_MIN) / (DISK_FULL_MAX - DISK_FULL_MIN)) * 1000
  const diskHighStart =
    ((diskMax - DISK_FULL_MIN) / (DISK_FULL_MAX - DISK_FULL_MIN)) * 1000
  const diskHighWidth = Math.max(0, 1000 - diskHighStart)

  const ramNarrowed = ramMin > RAM_FULL_MIN || ramMax < RAM_FULL_MAX
  const diskNarrowed = diskMin > DISK_FULL_MIN || diskMax < DISK_FULL_MAX

  const titleClass = binaryLabels
    ? 'channel-title channel-title--binary'
    : 'channel-title'
  const gpuLabel = binaryLabels ? BINARY_CHANNEL_LABELS.GPU : 'GPU'
  const ramLabel = binaryLabels ? BINARY_CHANNEL_LABELS.RAM : 'RAM'
  const diskLabel = binaryLabels ? BINARY_CHANNEL_LABELS.DISK : 'DISK'

  return (
    <form className="hardware-controls-rack" onSubmit={handleFormSubmit}>
      <div className="controls-channels">
        <div className={getChannelClass('channel-box channel-box--gpu', fieldStatus.gpu)}>
          <div className="channel-label-row">
            <span className={titleClass}>
              <span className="ms-icon" aria-hidden="true">developer_board</span>
              <span>{gpuLabel}</span>
            </span>
          </div>
          <GpuComboBox
            gpuCatalog={gpuCatalog}
            selectedGpu={selectedGpu}
            disabledGpuIds={disabledGpuIds}
            onSelectGpu={onSelectGpu}
            disabled={gpuLocked}
          />
        </div>

        <div className={getChannelClass('channel-box', fieldStatus.memory)}>
          <div className="channel-label-row">
            <label htmlFor="ram-number-input" className={titleClass}>
              <span className="ms-icon" aria-hidden="true">memory</span>
              <span>{ramLabel}</span>
            </label>
            <div className="channel-right-meta">
              <span
                className={
                  ramNarrowed
                    ? 'channel-unit channel-unit--narrowed'
                    : 'channel-unit'
                }
              >
                {formatRangeUnit(ramMin, ramMax, RAM_FULL_MIN, RAM_FULL_MAX)}
              </span>
            </div>
          </div>
          <div className="fader-row">
            <div className="fader-slider-wrap">
              <div
                className={getTrackShellClass(
                  ramMin,
                  ramMax,
                  RAM_FULL_MIN,
                  RAM_FULL_MAX
                )}
                aria-hidden="true"
              >
                <svg
                  className="fader-bounds-svg"
                  viewBox="0 0 1000 8"
                  preserveAspectRatio="none"
                >
                  {ramMin > RAM_FULL_MIN && (
                    <>
                      <rect
                        className="fader-disabled-zone"
                        x="0"
                        y="0"
                        width={ramLowWidth}
                        height="8"
                      />
                      <rect
                        className="fader-bound-stop"
                        x={Math.max(0, ramLowWidth - 5)}
                        y="0"
                        width="5"
                        height="8"
                      />
                    </>
                  )}
                  {ramMax < RAM_FULL_MAX && (
                    <>
                      <rect
                        className="fader-disabled-zone"
                        x={ramHighStart}
                        y="0"
                        width={ramHighWidth}
                        height="8"
                      />
                      <rect
                        className="fader-bound-stop"
                        x={ramHighStart}
                        y="0"
                        width="5"
                        height="8"
                      />
                    </>
                  )}
                </svg>
              </div>
              <input
                type="range"
                className="hardware-slider"
                min={RAM_FULL_MIN}
                max={RAM_FULL_MAX}
                step="1"
                value={memoryGb}
                onChange={handleRamSliderChange}
                disabled={memLocked}
                aria-label="Memory GB"
              />
            </div>

            <div className="num-stepper-box">
              <input
                id="ram-number-input"
                type="number"
                inputMode="numeric"
                className="hardware-num-input"
                min={ramMin}
                max={ramMax}
                value={ramDraft !== null ? ramDraft : memoryGb}
                onChange={handleRamInputChange}
                onBlur={handleRamInputBlur}
                onKeyDown={handleRamInputKeyDown}
                disabled={memLocked}
              />
              <div className="num-stepper-arrows">
                <button
                  type="button"
                  ref={ramUpRef}
                  className="num-step-btn"
                  disabled={ramUpDisabled}
                  aria-label="Increase RAM"
                  tabIndex={-1}
                >
                  <span className="ms-icon" aria-hidden="true">
                    keyboard_arrow_up
                  </span>
                </button>
                <button
                  type="button"
                  ref={ramDownRef}
                  className="num-step-btn"
                  disabled={ramDownDisabled}
                  aria-label="Decrease RAM"
                  tabIndex={-1}
                >
                  <span className="ms-icon" aria-hidden="true">
                    keyboard_arrow_down
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className={getChannelClass('channel-box', fieldStatus.storage)}>
          <div className="channel-label-row">
            <label htmlFor="storage-number-input" className={titleClass}>
              <span className="ms-icon" aria-hidden="true">hard_drive</span>
              <span>{diskLabel}</span>
            </label>
            <div className="channel-right-meta">
              <span
                className={
                  diskNarrowed
                    ? 'channel-unit channel-unit--narrowed'
                    : 'channel-unit'
                }
              >
                {formatRangeUnit(diskMin, diskMax, DISK_FULL_MIN, DISK_FULL_MAX)}
              </span>
            </div>
          </div>
          <div className="fader-row">
            <div className="fader-slider-wrap">
              <div
                className={getTrackShellClass(
                  diskMin,
                  diskMax,
                  DISK_FULL_MIN,
                  DISK_FULL_MAX
                )}
                aria-hidden="true"
              >
                <svg
                  className="fader-bounds-svg"
                  viewBox="0 0 1000 8"
                  preserveAspectRatio="none"
                >
                  {diskMin > DISK_FULL_MIN && (
                    <>
                      <rect
                        className="fader-disabled-zone"
                        x="0"
                        y="0"
                        width={diskLowWidth}
                        height="8"
                      />
                      <rect
                        className="fader-bound-stop"
                        x={Math.max(0, diskLowWidth - 5)}
                        y="0"
                        width="5"
                        height="8"
                      />
                    </>
                  )}
                  {diskMax < DISK_FULL_MAX && (
                    <>
                      <rect
                        className="fader-disabled-zone"
                        x={diskHighStart}
                        y="0"
                        width={diskHighWidth}
                        height="8"
                      />
                      <rect
                        className="fader-bound-stop"
                        x={diskHighStart}
                        y="0"
                        width="5"
                        height="8"
                      />
                    </>
                  )}
                </svg>
              </div>
              <input
                type="range"
                className="hardware-slider"
                min={DISK_FULL_MIN}
                max={DISK_FULL_MAX}
                step="1"
                value={storageGb}
                onChange={handleDiskSliderChange}
                disabled={storageLocked}
                aria-label="Storage GB"
              />
            </div>

            <div className="num-stepper-box">
              <input
                id="storage-number-input"
                type="number"
                inputMode="numeric"
                className="hardware-num-input"
                min={diskMin}
                max={diskMax}
                value={diskDraft !== null ? diskDraft : storageGb}
                onChange={handleDiskInputChange}
                onBlur={handleDiskInputBlur}
                onKeyDown={handleDiskInputKeyDown}
                disabled={storageLocked}
              />
              <div className="num-stepper-arrows">
                <button
                  type="button"
                  ref={diskUpRef}
                  className="num-step-btn"
                  disabled={diskUpDisabled}
                  aria-label="Increase Disk"
                  tabIndex={-1}
                >
                  <span className="ms-icon" aria-hidden="true">
                    keyboard_arrow_up
                  </span>
                </button>
                <button
                  type="button"
                  ref={diskDownRef}
                  className="num-step-btn"
                  disabled={diskDownDisabled}
                  aria-label="Decrease Disk"
                  tabIndex={-1}
                >
                  <span className="ms-icon" aria-hidden="true">
                    keyboard_arrow_down
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="guess-action-deck">
        <button
          type="submit"
          className="guess-submit-btn"
          disabled={disabled || !selectedGpu}
        >
          <span>GUESS</span>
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

        <div
          className="snark-readout-box"
          role="status"
          aria-live="polite"
          aria-label="AI Roast"
          title="AI Roast"
        >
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
