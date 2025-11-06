'use client'

import {OverlayPluginDefinition} from '@sanity/visual-editing/react'
// import {MyFirstPlugin} from '@/sanity/presentation/plugins/my-first-plugin'
import { StringControlPlugin } from '@/sanity/presentation/plugins/string-control-plugin'
import { TogglePlugin } from '@/sanity/presentation/plugins/toggle-plugin'
import { CloseableExclusivePlugin } from '@/sanity/presentation/plugins/closable-exclusive-plugin'
import { DocumentEditorPlugin } from '@/sanity/presentation/plugins/document-editor-plugin'
import { InfoSectionEditorPlugin } from '@/sanity/presentation/plugins/info-section-editor-plugin'

export const plugins: OverlayPluginDefinition[] = [
//   MyFirstPlugin()
StringControlPlugin(),
TogglePlugin(),
// CloseableExclusivePlugin()
// DocumentEditorPlugin(),
// InfoSectionEditorPlugin(),
]
