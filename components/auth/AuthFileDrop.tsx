'use client'

/**
 * Dépôt de fichier au style de la maquette. Même comportement que
 * components/ui/file-upload.tsx : les fichiers plus lourds que maxSize sont
 * écartés, en mode multiple les nouveaux s'ajoutent aux précédents, sinon
 * seul le premier est gardé. La validation reste celle du schéma zod.
 */
import { useEffect, useId, useMemo, useState, type DragEvent } from 'react'
import { useTranslations } from 'next-intl'
import shop from '@/components/shop/shop.module.css'
import { AuthIcon, FormError } from './AuthParts'
import a from './auth.module.css'

interface AuthFileDropProps {
  accept: string
  multiple?: boolean
  maxSize?: number
  value: File[]
  onFilesChange: (files: File[]) => void
  title: string
  hint?: string
  error?: string
  label: string
}

function sizeLabel(bytes: number) {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(bytes / 1000))} Ko`
}

function typeLabel(file: File) {
  if (file.type === 'application/pdf') return 'PDF'
  return file.type.split('/')[1]?.toUpperCase().slice(0, 4) || 'DOC'
}

function FilePreview({ file }: { file: File }) {
  const url = useMemo(() => (file.type.startsWith('image/') ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])
  if (!url) return <span className={a.fileType}>{typeLabel(file)}</span>
  return (
    <span className={a.fileType}>
      {/* Aperçu local (blob:), next/image ne s'applique pas. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" />
    </span>
  )
}

export function AuthFileDrop({
  accept,
  multiple = false,
  maxSize = 5000000,
  value,
  onFilesChange,
  title,
  hint,
  error,
  label,
}: AuthFileDropProps) {
  const id = useId()
  const t = useTranslations('auth')
  const [dragActive, setDragActive] = useState(false)

  const handleFiles = (newFiles: File[]) => {
    const validFiles = newFiles.filter((file) => file.size <= maxSize)
    if (multiple) onFilesChange([...value, ...validFiles])
    else onFilesChange(validFiles.slice(0, 1))
  }

  const onDrag = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true)
    else if (e.type === 'dragleave') setDragActive(false)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFiles(Array.from(e.dataTransfer.files))
  }

  return (
    <div className={a.field}>
      <label
        htmlFor={id}
        className={`${a.drop} ${dragActive ? a.dropActive : ''} ${error ? a.dropInvalid : ''}`}
        onDragEnter={onDrag}
        onDragLeave={onDrag}
        onDragOver={onDrag}
        onDrop={onDrop}
      >
        <AuthIcon name="upload" />
        <span className={a.dropTitle}>{title}</span>
        {hint && <span className={a.hint}>{hint}</span>}
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) handleFiles(Array.from(e.target.files))
          }}
        />
      </label>
      <FormError id={`${id}-error`} message={error} />

      {value.length > 0 && (
        <ul className={a.files}>
          {value.map((file, index) => (
            <li key={`${file.name}-${index}`} className={`${shop.panel} ${a.file}`}>
              <FilePreview file={file} />
              <span className={a.fileMain}>
                <span className={a.fileName}>{file.name}</span>
                <span className={a.hint}>{sizeLabel(file.size)}</span>
              </span>
              <button
                type="button"
                className={a.iconBtn}
                aria-label={t('onboardingCopy.document.remove', { name: file.name })}
                onClick={() => onFilesChange(value.filter((_, i) => i !== index))}
              >
                <AuthIcon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
