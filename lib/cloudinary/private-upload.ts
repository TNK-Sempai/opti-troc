'use client'

import { logError } from '@/lib/logger'
import { getOfficialDocumentUploadSignature } from '@/app/[locale]/(auth)/onboarding/document-actions'

export interface UploadedPrivateDocument {
  publicId: string
  resourceType: 'image' | 'raw'
}

/**
 * Envoi signé du justificatif (bloc 12) : la signature vient du serveur, le
 * fichier part directement chez Cloudinary en type "authenticated" (non
 * lisible par une URL publique). Aucune URL n'est renvoyée au navigateur.
 */
export async function uploadOfficialDocument(file: File): Promise<UploadedPrivateDocument> {
  const signed = await getOfficialDocumentUploadSignature()
  if (!signed.success) throw new Error(signed.error)
  const { cloudName, apiKey, timestamp, signature, folder, type } = signed.params

  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', apiKey)
  formData.append('timestamp', String(timestamp))
  formData.append('signature', signature)
  formData.append('folder', folder)
  formData.append('type', type)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    logError('uploadOfficialDocument', errorData)
    throw new Error(errorData.error?.message || "Erreur lors de l'upload")
  }

  const data = await response.json()
  return {
    publicId: data.public_id,
    resourceType: data.resource_type === 'raw' ? 'raw' : 'image',
  }
}
