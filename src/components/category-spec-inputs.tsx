'use client'

import { CATEGORY_SPEC_CONFIG } from '@/lib/ad-spec-helper'

interface CategorySpecInputsProps {
    category: string
    initialSpecs?: Record<string, string>
}

export default function CategorySpecInputs({ category, initialSpecs = {} }: CategorySpecInputsProps) {
    const fields = CATEGORY_SPEC_CONFIG[category]

    if (!fields || fields.length === 0) return null

    return (
        <div className="mai-form-row-2" style={{ paddingTop: '0.25rem' }}>
            {fields.map(field => {
                const defaultValue = initialSpecs[field.label] || initialSpecs[field.key] || ''

                return (
                    <div key={field.key} className="mai-field">
                        <label className="mai-label">
                            {field.label}
                        </label>

                        {field.type === 'select' ? (
                            <select
                                name={`spec_${field.key}`}
                                defaultValue={defaultValue}
                                className="mai-select"
                            >
                                <option value="">Select {field.label}...</option>
                                {field.options?.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </select>
                        ) : field.type === 'number' ? (
                            <input
                                type="number"
                                name={`spec_${field.key}`}
                                placeholder={field.placeholder || ''}
                                defaultValue={defaultValue}
                                className="mai-input"
                            />
                        ) : (
                            <input
                                type="text"
                                name={`spec_${field.key}`}
                                placeholder={field.placeholder || ''}
                                defaultValue={defaultValue}
                                className="mai-input"
                            />
                        )}
                    </div>
                )
            })}
        </div>
    )
}
