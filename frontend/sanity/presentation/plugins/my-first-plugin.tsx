'use client'

import {defineOverlayPlugin} from '@sanity/visual-editing/unstable_overlay-components'

export const MyFirstPlugin = defineOverlayPlugin(() => ({
  type: 'hud',
  name: 'my-first-plugin',
  title: 'My First Plugin!',
  component: function MyFirstPluginComponent() {
    return <div>Hello World</div>
  },
}));

