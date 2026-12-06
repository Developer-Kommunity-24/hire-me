'use client'

import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  GITHUB_STRIP_PATTERN,
  LINKEDIN_STRIP_PATTERN,
  PrefixedUrlInput,
} from '@/components/ui/prefixed-url-input'
import { SearchableCombobox } from '@/components/ui/searchable-combobox'
import { MANGALORE_SCHOOL_OPTIONS } from '@/lib/constants/education'
import type { BasicInfoSectionProps, ProfileData } from '../types'

export default function BasicInfoSection({
  data,
  onChange,
  errors,
  otherLinkErrors,
}: BasicInfoSectionProps) {
  const handleFieldChange = (field: keyof ProfileData, value: string) => {
    onChange({ ...data, [field]: value })
  }

  const handleOtherLinkChange = (index: number, field: 'label' | 'url', value: string) => {
    const updated = data.otherLinks.map((link, i) =>
      i === index ? { ...link, [field]: value } : link,
    )
    onChange({ ...data, otherLinks: updated })
  }

  const handleAddOtherLink = () => {
    onChange({
      ...data,
      otherLinks: [...data.otherLinks, { label: '', url: '' }],
    })
  }

  const handleRemoveOtherLink = (index: number) => {
    onChange({
      ...data,
      otherLinks: data.otherLinks.filter((_, i) => i !== index),
    })
  }

  return (
    <Card>
      <CardContent>
        <div className="border-b border-border-subtle pb-4 mb-6">
          <h2 className="text-xl font-bold tracking-tight text-text-main">Basic Information</h2>
          <p className="text-xs text-text-muted mt-1">
            Manage your personal details and public contact information.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="sm:col-span-2">
            <label
              htmlFor="edit-name"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Full Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="edit-name"
              type="text"
              value={data.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              placeholder="e.g. Alex Mercer"
              aria-invalid={Boolean(errors?.name)}
            />
            {errors?.name && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="edit-degree"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Headline / Degree Description
            </label>
            <Input
              id="edit-degree"
              type="text"
              value={data.degree}
              onChange={(e) => handleFieldChange('degree', e.target.value)}
              placeholder="e.g. B.S. Computer Science, Stanford University '25"
              aria-invalid={Boolean(errors?.degree)}
            />
            {errors?.degree && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.degree}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-university"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              University
            </label>
            <SearchableCombobox
              id="edit-university"
              value={data.university || ''}
              onChange={(value) => handleFieldChange('university', value)}
              options={MANGALORE_SCHOOL_OPTIONS}
              allowCustom={false}
              placeholder="Search Mangalore / DK colleges..."
              emptyMessage="No matching Mangalore / DK colleges found"
            />
          </div>

          <div>
            <label
              htmlFor="edit-grad-year"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Graduation Year
            </label>
            <Input
              id="edit-grad-year"
              type="text"
              value={data.graduationYear || ''}
              onChange={(e) => handleFieldChange('graduationYear', e.target.value)}
              placeholder="e.g. 2025"
            />
          </div>

          <div>
            <label
              htmlFor="edit-location"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Location
            </label>
            <Input
              id="edit-location"
              type="text"
              value={data.location}
              onChange={(e) => handleFieldChange('location', e.target.value)}
              placeholder="e.g. San Francisco, CA"
            />
          </div>

          <div>
            <label
              htmlFor="edit-email"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Email Address
            </label>
            <Input
              id="edit-email"
              type="email"
              value={data.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              placeholder="e.g. alex@example.edu"
              aria-invalid={Boolean(errors?.email)}
            />
            {errors?.email && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-github"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              GitHub Username
            </label>
            <PrefixedUrlInput
              id="edit-github"
              value={data.github}
              onChange={(value) => handleFieldChange('github', value)}
              prefix="https://github.com/"
              displayPrefix="github.com/"
              stripPattern={GITHUB_STRIP_PATTERN}
              placeholder="alexm"
              aria-invalid={Boolean(errors?.github)}
            />
            {errors?.github && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.github}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-linkedin"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              LinkedIn Username
            </label>
            <PrefixedUrlInput
              id="edit-linkedin"
              value={data.linkedin || ''}
              onChange={(value) => handleFieldChange('linkedin', value)}
              prefix="https://linkedin.com/in/"
              displayPrefix="linkedin.com/in/"
              stripPattern={LINKEDIN_STRIP_PATTERN}
              placeholder="alexm"
              aria-invalid={Boolean(errors?.linkedin)}
            />
            {errors?.linkedin && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.linkedin}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-portfolio"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Portfolio URL
            </label>
            <Input
              id="edit-portfolio"
              type="url"
              value={data.portfolio || ''}
              onChange={(e) => handleFieldChange('portfolio', e.target.value)}
              placeholder="e.g. https://alexm.dev"
              aria-invalid={Boolean(errors?.portfolio)}
            />
            {errors?.portfolio && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.portfolio}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-resume-link"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Resume Link
            </label>
            <Input
              id="edit-resume-link"
              type="url"
              value={data.resumeLink || ''}
              onChange={(e) => handleFieldChange('resumeLink', e.target.value)}
              placeholder="e.g. https://drive.google.com/file/d/.../view"
              aria-invalid={Boolean(errors?.resumeLink)}
            />
            {errors?.resumeLink && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.resumeLink}
              </p>
            )}
          </div>

          <div className="sm:col-span-2 pt-2 border-t border-border-subtle">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div>
                <p className="text-xs font-bold text-text-muted uppercase tracking-wider">
                  Other Links
                </p>
                <p className="text-xs text-text-muted mt-0.5">
                  Add extra links such as Kaggle, Dribbble, Medium, or personal projects.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleAddOtherLink}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Link
              </Button>
            </div>

            {data.otherLinks.length > 0 && (
              <div className="space-y-3 mt-3">
                {data.otherLinks.map((link, index) => {
                  const rowError = otherLinkErrors?.[index]
                  return (
                    <div
                      key={index}
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1.6fr_auto] gap-2.5 items-start"
                    >
                      <div>
                        <Input
                          type="text"
                          value={link.label}
                          onChange={(e) => handleOtherLinkChange(index, 'label', e.target.value)}
                          placeholder="Label (e.g. Kaggle)"
                          aria-label={`Other link ${index + 1} label`}
                          aria-invalid={Boolean(rowError?.label)}
                        />
                        {rowError?.label && (
                          <p className="mt-1 text-xs text-red-500 font-medium" role="alert">
                            {rowError.label}
                          </p>
                        )}
                      </div>

                      <div>
                        <Input
                          type="url"
                          value={link.url}
                          onChange={(e) => handleOtherLinkChange(index, 'url', e.target.value)}
                          placeholder="https://..."
                          aria-label={`Other link ${index + 1} URL`}
                          aria-invalid={Boolean(rowError?.url)}
                        />
                        {rowError?.url && (
                          <p className="mt-1 text-xs text-red-500 font-medium" role="alert">
                            {rowError.url}
                          </p>
                        )}
                      </div>

                      <div className="pt-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleRemoveOtherLink(index)}
                          aria-label={`Remove link ${index + 1}`}
                        >
                          <Trash2 className="w-4 h-4 text-text-muted" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
