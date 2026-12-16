import { useEffect, useMemo, useRef, useState } from 'react'
import { ALLOWED_GPU_BRANDS } from '../data/gpuService.js'
import { useDelegatedClick, useDomClick } from '../hooks/useDomClick.js'

const BRAND_FILTERS = ['ALL', ...ALLOWED_GPU_BRANDS]

export default function GpuComboBox({
  gpuCatalog,
  selectedGpu,
  disabledGpuIds,
  onSelectGpu,
  disabled,
}) {
  const [query, setQuery] = useState('')
  const [brandFilter, setBrandFilter] = useState('ALL')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const wrapperRef = useRef(null)

  useEffect(() => {
    const handleOutsidePointerDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () =>
      document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [])

  const dropdownOpen = isOpen && !disabled

  const filteredGpus = useMemo(() => {
    const byBrand =
      brandFilter === 'ALL'
        ? gpuCatalog
        : gpuCatalog.filter((gpu) => gpu.manufacturer === brandFilter)

    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return byBrand

    const tokens = trimmed.split(/\s+/)
    return byBrand.filter((gpu) => {
      const hay = `${gpu.manufacturer} ${gpu.name} ${gpu.releasedYear}`.toLowerCase()
      return tokens.every((tok) => hay.includes(tok))
    })
  }, [gpuCatalog, brandFilter, query])

  const chooseGpu = (gpu) => {
    if (!gpu || disabledGpuIds?.has(gpu.id)) return
    onSelectGpu(gpu)
    setQuery('')
    setIsOpen(false)
  }

  const toggleBtnRef = useDomClick(() => {
    if (disabled) return
    setIsOpen((prev) => {
      const next = !prev
      if (next) {
        setQuery('')
        setActiveIndex(-1)
      }
      return next
    })
  })

  const brandTabsRef = useDelegatedClick('[data-brand]', (target) => {
    const picked = target.getAttribute('data-brand')
    if (picked) {
      setBrandFilter(picked)
      setActiveIndex(-1)
    }
  })

  const listRef = useDelegatedClick('[data-gpu-id]', (target) => {
    const gpuId = target.getAttribute('data-gpu-id')
    if (!gpuId || disabledGpuIds?.has(gpuId)) return
    const found = gpuCatalog.find((g) => g.id === gpuId)
    if (found) {
      chooseGpu(found)
    }
  })

  const handleInputFocus = () => {
    if (disabled) return
    setIsOpen(true)
    setQuery('')
    setActiveIndex(-1)
  }

  const handleInputChange = (event) => {
    setQuery(event.target.value)
    setIsOpen(true)
    setActiveIndex(-1)
  }

  const findNextEnabledIndex = (startIdx, step) => {
    const len = filteredGpus.length
    if (len === 0) return -1
    for (let offset = 1; offset <= len; offset += 1) {
      const candidateIdx = (startIdx + step * offset + len * 2) % len
      const candidate = filteredGpus[candidateIdx]
      if (candidate && !disabledGpuIds?.has(candidate.id)) {
        return candidateIdx
      }
    }
    return -1
  }

  const handleKeyDown = (event) => {
    if (disabled) return
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex(
        event.key === 'ArrowDown' ? findNextEnabledIndex(-1, 1) : -1
      )
      return
    }
    if (!isOpen) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => findNextEnabledIndex(prev < 0 ? -1 : prev, 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) =>
        findNextEnabledIndex(prev < 0 ? filteredGpus.length : prev, -1)
      )
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (
        activeIndex >= 0 &&
        filteredGpus[activeIndex] &&
        !disabledGpuIds?.has(filteredGpus[activeIndex].id)
      ) {
        chooseGpu(filteredGpus[activeIndex])
      } else if (query.trim()) {
        const enabledMatches = filteredGpus.filter(
          (g) => !disabledGpuIds?.has(g.id)
        )
        if (enabledMatches.length === 1) {
          chooseGpu(enabledMatches[0])
        }
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setIsOpen(false)
      setActiveIndex(-1)
    }
  }

  const displayValue = dropdownOpen
    ? query
    : selectedGpu
      ? selectedGpu.fullName
      : ''

  return (
    <div className="gpu-combobox" ref={wrapperRef}>
      <div className="gpu-combobox-bar">
        <input
          type="text"
          className="gpu-combobox-input"
          value={displayValue}
          placeholder="RTX 3060, RX 580, ARC A750..."
          onFocus={handleInputFocus}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-label="GPU"
          autoComplete="off"
        />
        <button
          type="button"
          ref={toggleBtnRef}
          className="gpu-combobox-toggle"
          disabled={disabled}
          aria-label="Toggle GPU list"
        >
          <span className="ms-icon" aria-hidden="true">
            {dropdownOpen ? 'expand_less' : 'expand_more'}
          </span>
        </button>
      </div>

      {dropdownOpen && (
        <div className="gpu-combobox-popover">
          <div className="gpu-brand-tabs" ref={brandTabsRef}>
            {BRAND_FILTERS.map((brand) => (
              <button
                key={brand}
                type="button"
                data-brand={brand}
                className={
                  brandFilter === brand
                    ? 'gpu-brand-tab gpu-brand-tab--active'
                    : 'gpu-brand-tab'
                }
              >
                <span>{brand.toUpperCase()}</span>
              </button>
            ))}
          </div>

          <div
            className="gpu-combobox-dropdown"
            ref={listRef}
            role={filteredGpus.length > 0 ? 'listbox' : undefined}
            aria-label={filteredGpus.length > 0 ? 'GPU options' : undefined}
          >
            {filteredGpus.length === 0 ? (
              <div className="gpu-combobox-empty" role="status">
                <span>NO MATCH</span>
              </div>
            ) : (
              filteredGpus.map((gpu, idx) => {
                const isOptionDisabled = Boolean(disabledGpuIds?.has(gpu.id))
                const isSelected = selectedGpu?.id === gpu.id
                const isHighlighted =
                  !isOptionDisabled && activeIndex >= 0 && idx === activeIndex

                let itemClass = 'gpu-combobox-option'
                if (isOptionDisabled) {
                  itemClass += ' gpu-combobox-option--disabled'
                } else {
                  if (isSelected) itemClass += ' gpu-combobox-option--selected'
                  if (isHighlighted) itemClass += ' gpu-combobox-option--active'
                }

                return (
                  <button
                    key={gpu.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-gpu-id={gpu.id}
                    className={itemClass}
                    disabled={isOptionDisabled}
                    aria-disabled={isOptionDisabled}
                  >
                    <span className="gpu-opt-vendor">{gpu.manufacturer}</span>
                    <span className="gpu-opt-name">{gpu.shortModel}</span>
                    <span className="gpu-opt-meta">
                      {gpu.vramGb ? `${gpu.vramGb}G` : ''} {gpu.releasedYear}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
