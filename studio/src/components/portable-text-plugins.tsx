import type {PortableTextPluginsProps} from 'sanity'
import {PageBreakBehaviorPlugin} from './page-break-behavior-plugin'

/**
 * Portable Text Editor plugins wrapper
 * Add all PTE behavior plugins here
 */
export function PortableTextEditorPlugins(props: PortableTextPluginsProps) {
  return (
    <>
      {props.renderDefault(props)}
      <PageBreakBehaviorPlugin />
    </>
  )
}

