import {at, set} from '@sanity/mutate'
import {get} from '@sanity/util/paths'
import {useDocuments} from '@sanity/visual-editing/react'
import {defineOverlayPlugin} from '@sanity/visual-editing/unstable_overlay-components'

export const StringControlPlugin = defineOverlayPlugin(() => ({
  type: 'exclusive',
  name: 'string-control',
  title: 'String Control',
  component: function StringControlComponent(props) {
    const {node} = props

    // Get the document ID and field path from the Sanity node.
    const {id, path} = node

    const {getDocument} = useDocuments()
    // Get the optimistic document using the document ID.
    const doc = getDocument(id)

    const onChange = () => {
      doc.patch(async ({getSnapshot}) => {
        const snapshot = await getSnapshot()
        // Get the current value using the document snapshot and the field path.
        const currentValue = get<string>(snapshot, path)
        // Append "!" to the string.
        const newValue = `${currentValue}!`
        // Use `@sanity/mutate` functions to create the document patches.
        return [at(path, set(newValue))]
      })
    }

    return (
      <button
        // Tailwind CSS classes
        className="rounded bg-blue-500 px-2 py-1 text-sm text-white"
        onClick={onChange}
      >
        Click Me 🎉
      </button>
    )
  },
  guard: (context) => {
    // This plugin only supports string fields.
    return context.type === 'string'
  },
}))