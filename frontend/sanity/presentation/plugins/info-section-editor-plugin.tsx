'use client'

import {at, set, unset} from '@sanity/mutate'
import {get} from '@sanity/util/paths'
import {useDocuments} from '@sanity/visual-editing/react'
import {defineOverlayPlugin} from '@sanity/visual-editing/unstable_overlay-components'
import {PortableText} from 'next-sanity'
import {useState, useEffect} from 'react'

export const InfoSectionEditorPlugin = defineOverlayPlugin(() => ({
  type: 'exclusive',
  name: 'info-section-editor',
  title: 'Edit Info Section',
  component: function InfoSectionEditorComponent(props: any) {
    const {closeExclusiveView, node} = props
    const [heading, setHeading] = useState<string>('')
    const [subheading, setSubheading] = useState<string>('')
    const [content, setContent] = useState<any[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [basePath, setBasePath] = useState<(string | number)[]>([])
    const {getDocument} = useDocuments()

    // Debug: Log props to understand what we're receiving
    useEffect(() => {
      console.log('InfoSectionEditor props:', props)
      console.log('InfoSectionEditor node:', node)
    }, [props, node])

    // Get document ID and determine base path from node
    const [docId, setDocId] = useState<string | null>(() => {
      const initialId = node?.id || null
      console.log('Initial docId:', initialId)
      return initialId
    })

    // Extract base path from node.path
    // The path might be an array like ['pageBuilder', 0] or ['pageBuilder', 0, 'heading']
    // Or it might be a string like 'pageBuilder[_key="..."]' or need to be parsed
    useEffect(() => {
      console.log('Node effect - node:', node)
      
      if (node?.id) {
        console.log('Setting docId to:', node.id)
        setDocId(node.id)
      } else {
        console.warn('No node.id found in node:', node)
      }

      let path: (string | number)[] = []
      
      if (node?.path) {
        if (Array.isArray(node.path)) {
          // Path is already an array
          path = node.path as (string | number)[]
          console.log('Node path (array):', path)
        } else if (typeof node.path === 'string') {
          // Path might be a GROQ-style string like 'pageBuilder[_key="..."]'
          // For now, we'll need to parse it or try to get the index from the document
          console.log('Node path (string):', node.path)
          // We'll handle this after loading the document
        }
        
        // If we have an array path, extract the base path
        if (path.length > 0 && path[0] === 'pageBuilder' && path.length >= 2) {
          const base = path.slice(0, 2)
          console.log('Setting basePath to:', base)
          setBasePath(base)
          return
        }
      }
      
      // If we don't have a valid array path, we'll try to find it by _key
      // Store the _key if available from node data
      if (node?._key) {
        console.log('Found _key in node:', node._key)
        // We'll need to find the index in pageBuilder array
        // Set a temporary marker so we can find it later
        setBasePath(['pageBuilder', node._key as string | number])
      } else {
        console.warn('No valid path or _key found. node:', node)
        setBasePath([])
      }
    }, [node])

    // Load infoSection data
    useEffect(() => {
      if (!docId || basePath.length === 0) {
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      const doc = getDocument(docId)
      if (!doc) {
        setIsLoading(false)
        return
      }

      let isMounted = true
      let timeoutId: NodeJS.Timeout | null = null

      const loadInfoSection = async () => {
        try {
          const snapshotPromise = doc.getSnapshot()
          const timeoutPromise = new Promise((_, reject) => {
            timeoutId = setTimeout(() => reject(new Error('Timeout loading document')), 10000)
          })
          
          const snapshot = await Promise.race([snapshotPromise, timeoutPromise]) as any
          
          if (timeoutId) {
            clearTimeout(timeoutId)
            timeoutId = null
          }
          
          if (!isMounted) return
          
          if (!snapshot) {
            setIsLoading(false)
            return
          }

          // Get the infoSection object at basePath
          // If basePath[1] is a string (_key), find the item by _key
          let infoSection: any = null
          
          if (basePath.length === 2 && typeof basePath[1] === 'string') {
            // Find by _key in pageBuilder array
            const pageBuilder = get<any[]>(snapshot, ['pageBuilder']) || []
            const item = pageBuilder.find((item: any) => item._key === basePath[1])
            if (item) {
              infoSection = item
              // Update basePath to use the actual index (always update since we're converting from string _key to number index)
              const index = pageBuilder.indexOf(item)
              if (index >= 0) {
                setBasePath(['pageBuilder', index])
              }
            }
          } else {
            // Use array index directly
            infoSection = get<any>(snapshot, basePath)
          }
          
          if (infoSection && infoSection._type === 'infoSection') {
            setHeading(infoSection.heading || '')
            setSubheading(infoSection.subheading || '')
            setContent(infoSection.content || [])
          } else {
            // Not an infoSection - close the plugin
            console.warn('InfoSection not found at path:', basePath, 'Type:', infoSection?._type)
            closeExclusiveView()
          }
          
          setIsLoading(false)
        } catch (error) {
          console.error('Error loading infoSection:', error)
          if (timeoutId) {
            clearTimeout(timeoutId)
          }
          if (isMounted) {
            setIsLoading(false)
          }
        }
      }

      loadInfoSection()
      
      return () => {
        isMounted = false
        if (timeoutId) {
          clearTimeout(timeoutId)
        }
      }
    }, [docId, basePath, getDocument])

    const handleSave = async () => {
      if (!docId || basePath.length === 0) return
      
      const doc = getDocument(docId)
      if (!doc) return

      setIsSaving(true)
      try {
        await doc.patch(async ({getSnapshot}: {getSnapshot: () => Promise<any>}) => {
          const snapshot = await getSnapshot()
          const patches: any[] = []

          // Get current values
          const currentHeading = get<string>(snapshot, [...basePath, 'heading'])
          const currentSubheading = get<string>(snapshot, [...basePath, 'subheading'])

          // Patch heading if changed
          if (heading !== currentHeading) {
            if (heading.trim() === '') {
              patches.push(at([...basePath, 'heading'], unset()))
            } else {
              patches.push(at([...basePath, 'heading'], set(heading)))
            }
          }

          // Patch subheading if changed
          if (subheading !== currentSubheading) {
            if (subheading.trim() === '') {
              patches.push(at([...basePath, 'subheading'], unset()))
            } else {
              patches.push(at([...basePath, 'subheading'], set(subheading)))
            }
          }

          return patches
        })
        
        // Close after successful save
        setTimeout(() => {
          closeExclusiveView()
        }, 300)
      } catch (error) {
        console.error('Error saving infoSection:', error)
        alert('Failed to save changes. Please try again.')
      } finally {
        setIsSaving(false)
      }
    }

    if (!docId || basePath.length === 0) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">Info Section Editor</h2>
            <p className="mb-4 text-gray-600">
              This plugin requires an infoSection context. Click on an infoSection in the page builder to edit it.
            </p>
            <div className="mb-4 rounded bg-gray-100 p-3 text-xs font-mono">
              <p>Debug Info:</p>
              <p>docId: {docId || 'null'}</p>
              <p>basePath: {JSON.stringify(basePath)}</p>
              <p>node.id: {node?.id || 'null'}</p>
              <p>node.path: {JSON.stringify(node?.path)}</p>
            </div>
            <button
              onClick={closeExclusiveView}
              className="w-full rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
            >
              Close
            </button>
          </div>
        </div>
      )
    }

    if (isLoading) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <p className="text-gray-600">Loading info section...</p>
          </div>
        </div>
      )
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-4xl rounded-lg bg-white shadow-xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-gray-50 px-6 py-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Edit Info Section</h2>
              <p className="mt-1 text-sm text-gray-500">Edit the content that appears on your site</p>
            </div>
            <button
              onClick={closeExclusiveView}
              className="rounded p-2 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
              aria-label="Close"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Editor - Styled like the frontend component */}
          <div className="max-h-[75vh] overflow-y-auto bg-white p-6">
            <div className="container mx-auto">
              <div className="max-w-3xl">
                {/* Heading - Editable */}
                <div className="mb-4">
                  <label className="mb-2 block text-xs font-medium uppercase text-gray-500">
                    Heading
                  </label>
                  <input
                    type="text"
                    value={heading}
                    onChange={(e) => setHeading(e.target.value)}
                    className="w-full text-2xl md:text-3xl lg:text-4xl font-bold border-none outline-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 -mx-2"
                    placeholder="Enter heading"
                  />
                  {/* Preview */}
                  {heading && (
                    <h2 className="mt-2 text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900">
                      {heading}
                    </h2>
                  )}
                </div>

                {/* Subheading - Editable */}
                <div className="mb-4">
                  <label className="mb-2 block text-xs font-medium uppercase text-gray-500">
                    Subheading
                  </label>
                  <input
                    type="text"
                    value={subheading}
                    onChange={(e) => setSubheading(e.target.value)}
                    className="w-full text-lg uppercase font-light border-none outline-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 -mx-2"
                    placeholder="Enter subheading"
                  />
                  {/* Preview */}
                  {subheading && (
                    <span className="block mt-4 mb-8 text-lg uppercase font-light text-gray-900/70">
                      {subheading}
                    </span>
                  )}
                </div>

                {/* Content - Read-only preview for now */}
                {content && content.length > 0 && (
                  <div className="mt-4">
                    <label className="mb-2 block text-xs font-medium uppercase text-gray-500">
                      Content (Read-only)
                    </label>
                    <div className="prose prose-a:text-brand mt-2 p-4 bg-gray-50 rounded">
                      <PortableText value={content} />
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      Content editing will be available in a future update. Use the Sanity Studio to edit rich text content.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t bg-gray-50 px-6 py-4">
            <button
              onClick={closeExclusiveView}
              className="rounded px-4 py-2 text-gray-700 hover:bg-gray-200"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    )
  },
}))

