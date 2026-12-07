import { useEffect, useRef, useState } from 'react'

// Attaches a click listener via addEventListener instead of JSX onclick attributes.
export function useDomClick(handler) {
  const handlerRef = useRef(handler)
  const [element, setElement] = useState(null)

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!element) return undefined
    const onElementClick = (event) => {
      if (handlerRef.current) {
        handlerRef.current(event)
      }
    }
    element.addEventListener('click', onElementClick)
    return () => {
      element.removeEventListener('click', onElementClick)
    }
  }, [element])

  return setElement
}

// Delegated click listener for lists/containers using data-* attributes.
export function useDelegatedClick(selector, callback) {
  const callbackRef = useRef(callback)
  const [container, setContainer] = useState(null)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  useEffect(() => {
    if (!container) return undefined
    const onContainerClick = (event) => {
      const target = event.target.closest(selector)
      if (target && container.contains(target) && callbackRef.current) {
        callbackRef.current(target, event)
      }
    }
    container.addEventListener('click', onContainerClick)
    return () => {
      container.removeEventListener('click', onContainerClick)
    }
  }, [container, selector])

  return setContainer
}
