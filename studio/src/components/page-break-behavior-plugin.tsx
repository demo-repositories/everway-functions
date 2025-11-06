import {useEditor} from '@portabletext/editor'
import {defineBehavior, execute} from '@portabletext/editor/behaviors'
import {useEffect} from 'react'

/**
 * Behavior that converts "-break" text into a line of dashes
 * When a user types "-break", it will be replaced with a line of dashes (-------)
 */
const pageBreakBehavior = defineBehavior({
  on: 'insert.text',
  guard: ({event, snapshot}) => {
    const text = event.text
    
    // Check if we're typing the last character 'k' of "-break"
    if (text === 'k' || text.endsWith('k')) {
      try {
        // Access context from snapshot - this is where the actual editor state is
        const context = (snapshot as any).context
        if (!context) {
          return false
        }
        
        // Get selection from context
        const selection = context.selection
        if (!selection) {
          return false
        }
        
        // Get blocks/value from context
        const blocks = context.value || context.blocks || []
        if (blocks.length === 0) {
          return false
        }
        
        // Get block and span indices from selection path
        const path = selection.anchor?.path || []
        let blockIndex: number | undefined
        let spanIndex: number | undefined
        
        // Path[0] should be the block index (a number) or a block object with _key
        if (typeof path[0] === 'number') {
          blockIndex = path[0]
        } else if (path[0] !== undefined) {
          // If it's not a number, find the block by _key
          const blockKey = path[0]?._key || path[0]
          blockIndex = blocks.findIndex((b: any) => b._key === blockKey || b === path[0])
        }
        
        // Path[2] should be the span index (a number) or a span object with _key
        if (typeof path[2] === 'number') {
          spanIndex = path[2]
        } else if (path[2] !== undefined && blockIndex !== undefined) {
          const block = blocks[blockIndex]
          if (block && block.children) {
            const spanKey = path[2]?._key || path[2]
            spanIndex = block.children.findIndex((s: any) => s._key === spanKey || s === path[2])
          }
        }
        
        if (blockIndex === undefined || spanIndex === undefined || blockIndex < 0 || spanIndex < 0) {
          return false
        }
        
        if (blockIndex >= blocks.length) {
          return false
        }
        
        const block = blocks[blockIndex]
        if (!block || block._type !== 'block' || !block.children) {
          return false
        }
        
        if (spanIndex >= block.children.length) {
          return false
        }
        
        const span = block.children[spanIndex]
        if (!span || !span.text) {
          return false
        }
        
        // Check if current text + new text ends with "-break"
        const combinedText = span.text + text
        if (combinedText.endsWith('-break')) {
          return {
            blockIndex,
            spanIndex,
            textBefore: combinedText.slice(0, -6),
          }
        }
      } catch (e) {
        console.error('[PageBreak] Error in guard:', e)
        return false
      }
    }
    
    return false
  },
  actions: [
    // Don't insert the 'k' if we detected "-break"
    ({event}, context) => {
      if (context) {
        return [] // Don't insert, we'll handle it
      }
      return [execute(event)] // Insert normally
    },
    // Delete "-break" text and insert line of dashes
    (_, context) => {
      if (!context) {
        return []
      }
      
      const actions = []
      
      // Delete backward 6 times to remove "-break"
      for (let i = 0; i < 6; i++) {
        actions.push(
          execute({
            type: 'delete',
            direction: 'backward',
            unit: 'character',
          })
        )
      }
      
      // Insert a line of dashes as text
      actions.push(
        execute({
          type: 'insert.text',
          text: '\n-------\n',
        })
      )
      
      return actions
    },
  ],
})

export function PageBreakBehaviorPlugin() {
  const editor = useEditor()
  
  useEffect(() => {
    const unregisterBehavior = editor.registerBehavior({
      behavior: pageBreakBehavior,
    })
  
    return () => {
      unregisterBehavior()
    }
  }, [editor])
  
  return null
}
