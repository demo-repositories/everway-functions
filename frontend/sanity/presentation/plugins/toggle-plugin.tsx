'use client'

import {useSharedState} from '@sanity/visual-editing'
import {defineOverlayPlugin} from '@sanity/visual-editing/unstable_overlay-components'

export const TogglePlugin = defineOverlayPlugin(() => ({
  type: 'hud',
  name: 'my-toggle-plugin',
  title: 'My Toggle Plugin!',
  component: function MyTogglePluginComponent() {
    const showMyPlugin = useSharedState<boolean>('showMyPlugin')

    if (!showMyPlugin) {
      return null
    }

    return <div>Hello World</div>
  },
}))
