'use client'

import {defineOverlayPlugin} from '@sanity/visual-editing/unstable_overlay-components'

export const CloseableExclusivePlugin = defineOverlayPlugin(() => ({
  type: 'exclusive',
  name: 'closeable-exclusive',
  title: 'Closeable Exclusive',
  component: function CloseableExclusiveComponent({closeExclusiveView}) {
    return (
      <button
        // Tailwind CSS classes
        className="absolute right-0 top-0 rounded bg-blue-500 px-2 py-1 text-sm text-white"
        onClick={() => closeExclusiveView()}
      >
        Close Me
      </button>
    )
  },
}))
