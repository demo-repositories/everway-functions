'use client'

import {at, set, unset} from '@sanity/mutate'
import {get} from '@sanity/util/paths'
import {useDocuments} from '@sanity/visual-editing/react'
import {defineOverlayPlugin} from '@sanity/visual-editing/unstable_overlay-components'
import {useState, useEffect, useMemo} from 'react'

export const DocumentEditorPlugin = defineOverlayPlugin(() => ({
  type: 'exclusive',
  name: 'document-editor',
  title: 'Document Editor',
  component: function DocumentEditorComponent(props: any) {
    const {closeExclusiveView, node} = props
    const [formData, setFormData] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [docType, setDocType] = useState<string>('')
    const [basePath, setBasePath] = useState<(string | number)[]>([])
    const {getDocument} = useDocuments()

    // Get document ID and path - exclusive plugins may receive node from props
    const [docId, setDocId] = useState<string | null>(() => {
      return node?.id || null
    })
    
    // Determine the base path and object type from node.path
    // node.path could be ['pageBuilder', 0, 'heading'] for a pageBuilder item
    // or ['heading'] for a page-level field
    useEffect(() => {
      if (node?.id) {
        setDocId(node.id)
      }
      
      // Extract base path from node.path
      // If path is ['pageBuilder', 0, 'heading'], base path is ['pageBuilder', 0]
      // If path is ['heading'], base path is []
      if (node?.path && Array.isArray(node.path)) {
        const path = node.path as (string | number)[]
        
        // Check if this is a pageBuilder item (path starts with 'pageBuilder')
        if (path[0] === 'pageBuilder' && path.length > 1) {
          // Base path is ['pageBuilder', index]
          setBasePath(path.slice(0, 2))
        } else {
          // It's a document-level field
          setBasePath([])
        }
      } else {
        setBasePath([])
      }
    }, [node?.id, node?.path])
    
    // Load document data when available
    // Wait for basePath to be determined (it will be set in the previous useEffect)
    useEffect(() => {
      if (!docId) {
        setIsLoading(false)
        return
      }

      // Reset loading state when basePath changes
      setIsLoading(true)

      // Get document inside effect to ensure fresh reference
      const doc = getDocument(docId)
      if (!doc) {
        setIsLoading(false)
        return
      }

      let isMounted = true
      let timeoutId: NodeJS.Timeout | null = null

      const loadDocument = async () => {
        try {
          // Add a timeout to prevent hanging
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

          // Get the object at the base path to determine its type
          let targetObject: any = snapshot
          let objectType = snapshot._type || ''
          
          // If we have a base path, navigate to that object
          if (basePath.length > 0) {
            targetObject = get<any>(snapshot, basePath)
            if (targetObject && targetObject._type) {
              objectType = targetObject._type
            }
          }
          
          setDocType(objectType)
          
          // Extract string fields for editing based on object type
          const stringFields: Record<string, string> = {}
          
          // Define fields to extract based on object type
          let stringFieldPaths: (string | number)[][] = []
          
          if (objectType === 'callToAction') {
            // Fields for callToAction object
            stringFieldPaths = [
              ['heading'],
              ['text'],
              ['buttonText'],
            ]
          } else if (objectType === 'infoSection') {
            // Fields for infoSection object
            stringFieldPaths = [
              ['heading'],
              ['subheading'],
            ]
          } else if (objectType === 'page') {
            // Fields for page document
            stringFieldPaths = [
              ['name'],
              ['heading'],
              ['subheading'],
              ['slug', 'current'],
            ]
          } else if (objectType === 'post') {
            // Fields for post document
            stringFieldPaths = [
              ['title'],
              ['excerpt'],
              ['slug', 'current'],
            ]
          } else {
            // Generic fields for other document types
            stringFieldPaths = [
              ['title'],
              ['name'],
              ['heading'],
              ['subheading'],
              ['excerpt'],
              ['slug', 'current'],
            ]
          }
          
          // Extract fields from the target object
          stringFieldPaths.forEach((fieldPath) => {
            try {
              // Construct the full path: basePath + fieldPath
              const fullPath = basePath.length > 0 
                ? [...basePath, ...fieldPath]
                : fieldPath
              
              const value = get<string>(snapshot, fullPath)
              if (value !== undefined && value !== null) {
                // Use the field path relative to the object (not full path) as the key
                const key = fieldPath.join('.')
                stringFields[key] = String(value)
              }
            } catch (err) {
              // Ignore errors for individual field paths
            }
          })
          
          if (isMounted) {
            setFormData(stringFields)
            setIsLoading(false)
          }
        } catch (error) {
          console.error('Error loading document:', error)
          if (timeoutId) {
            clearTimeout(timeoutId)
          }
          if (isMounted) {
            setIsLoading(false)
            // Set an error state or show error message
            setFormData({})
          }
        }
      }

      loadDocument()
      
      return () => {
        isMounted = false
        if (timeoutId) {
          clearTimeout(timeoutId)
        }
      }
    }, [docId, basePath, getDocument]) // Depend on docId, basePath, and getDocument

    const handleFieldChange = (fieldPath: string, value: string) => {
      setFormData((prev) => ({
        ...prev,
        [fieldPath]: value,
      }))
    }

    const handleSave = async () => {
      if (!docId) return
      
      const doc = getDocument(docId)
      if (!doc) return

      setIsSaving(true)
      try {
        await doc.patch(async ({getSnapshot}: {getSnapshot: () => Promise<any>}) => {
          const snapshot = await getSnapshot()
          const patches: any[] = []

          // Apply changes to each field
          Object.entries(formData).forEach(([fieldPath, newValue]) => {
            // fieldPath is relative to the object (e.g., 'heading')
            // We need to construct the full path: basePath + fieldPath
            const relativePath = fieldPath.split('.')
            const fullPath = basePath.length > 0 
              ? [...basePath, ...relativePath]
              : relativePath
            
            const currentValue = get<string>(snapshot, fullPath)
            
            if (newValue !== currentValue) {
              if (newValue.trim() === '') {
                // Unset empty values
                patches.push(at(fullPath, unset()))
              } else {
                // Set new value
                patches.push(at(fullPath, set(newValue)))
              }
            }
          })

          return patches
        })
        
        // Close the overlay after successful save
        setTimeout(() => {
          closeExclusiveView()
        }, 300)
      } catch (error) {
        console.error('Error saving document:', error)
        alert('Failed to save document. Please try again.')
      } finally {
        setIsSaving(false)
      }
    }

    if (!docId) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">Document Editor</h2>
            <p className="mb-4 text-gray-600">
              This plugin requires a document context. Click on a document element in the preview to edit it.
            </p>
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
            <p className="text-gray-600">Loading document...</p>
          </div>
        </div>
      )
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Edit Document</h2>
              {docType && (
                <p className="mt-1 text-sm text-gray-500 capitalize">Type: {docType}</p>
              )}
            </div>
            <button
              onClick={closeExclusiveView}
              className="rounded p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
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

          {/* Form */}
          <div className="max-h-[60vh] overflow-y-auto px-6 py-4">
            {Object.keys(formData).length === 0 ? (
              <p className="text-gray-500">No editable string fields found in this document</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(formData).map(([fieldPath, value]) => {
                  const label = fieldPath
                    .split('.')
                    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                    .join(' ')
                  
                  return (
                    <div key={fieldPath}>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => handleFieldChange(fieldPath, e.target.value)}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder={`Enter ${label.toLowerCase()}`}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
            <button
              onClick={closeExclusiveView}
              className="rounded px-4 py-2 text-gray-700 hover:bg-gray-100"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || Object.keys(formData).length === 0}
              className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    )
  },
  // Optional: Add guard to only show for documents with editable fields
  // guard: (context) => {
  //   return context.type !== undefined
  // },
}))

