import { useDomClick } from '../hooks/useDomClick.js'

export default function DebugSidebar({ isOpen, onToggle, currentGame, isPlaying }) {
  const toggleRef = useDomClick(() => {
    onToggle()
  })

  const byBrand = currentGame?.specs?.byBrand || {}

  return (
    <aside
      className={isOpen ? 'debug-sidebar debug-sidebar--open' : 'debug-sidebar'}
      aria-label="Debug Answers"
    >
      <button
        type="button"
        ref={toggleRef}
        className="debug-toggle-btn"
        title="Toggle Debug Sidebar"
      >
        <span className="ms-icon" aria-hidden="true">bug_report</span>
        <span>DEBUG</span>
        <span className="ms-icon" aria-hidden="true">
          {isOpen ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {isOpen && (
        <div className="debug-panel-body">
          {!isPlaying || !currentGame ? (
            <div className="debug-empty">IDLE</div>
          ) : (
            <div className="debug-rows">
              <div className="debug-row">
                <span className="debug-k">TIER</span>
                <span className="debug-v">
                  {currentGame.specTier || 'MIN'}
                </span>
              </div>
              <div className="debug-row">
                <span className="debug-k">NVIDIA</span>
                <span className="debug-v">
                  {byBrand.NVIDIA?.shortModel || '-'}
                </span>
              </div>
              <div className="debug-row">
                <span className="debug-k">AMD</span>
                <span className="debug-v">
                  {byBrand.AMD?.shortModel || '-'}
                </span>
              </div>
              <div className="debug-row">
                <span className="debug-k">INTEL</span>
                <span className="debug-v">
                  {byBrand.Intel?.shortModel || '-'}
                </span>
              </div>
              <div className="debug-row">
                <span className="debug-k">RAM</span>
                <span className="debug-v">{currentGame.specs.memoryGb} GB</span>
              </div>
              <div className="debug-row">
                <span className="debug-k">DISK</span>
                <span className="debug-v">{currentGame.specs.storageGb} GB</span>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
