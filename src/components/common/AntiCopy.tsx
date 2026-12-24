'use client'

import { useEffect } from 'react'

/**
 * Verrous anti-copie (phase de préparation) : aucun clic droit, aucune
 * touche de devtools / copie / impression / sauvegarde. Les raccourcis
 * internes (Cmd/Ctrl+R, Cmd/Ctrl+L, F5…) restent autorisés.
 * À la publication : retirer <AntiCopy /> du layout = déblocage complet.
 */
export function AntiCopy() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    const isEditable = (el: EventTarget | null) => {
      const node = el as HTMLElement | null
      if (!node) return false
      const tag = node.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || node.isContentEditable
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      // Devtools / sauvegarde / impression / recherche source.
      if (
        key === 'f12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if ((e.ctrlKey || e.metaKey) && ['p', 's', 'u'].includes(key)) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      // Copie bloquée partout, sauf dans un champ de saisie.
      if ((e.ctrlKey || e.metaKey) && key === 'c' && !isEditable(e.target)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    const onDragStart = (e: DragEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === 'IMG') e.preventDefault()
    }

    document.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('dragstart', onDragStart)
    return () => {
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('dragstart', onDragStart)
    }
  }, [])

  return null
}
