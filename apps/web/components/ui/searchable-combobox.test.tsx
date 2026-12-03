import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  MANGALORE_SCHOOL_OPTIONS,
  getSpecializationOptionsForDegree,
  shouldClearSpecializationOnDegreeChange,
} from '@/lib/constants/education'
import { SearchableCombobox } from './searchable-combobox'

describe('SearchableCombobox', () => {
  it('filters Mangalore colleges by keyword/abbreviation and selects an option', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        aria-invalid={false}
        value=""
        onChange={onChange}
        options={MANGALORE_SCHOOL_OPTIONS}
        allowCustom={false}
        placeholder="Search college"
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'sjec' } })

    const option = screen.getByRole('option', {
      name: /St\. Joseph Engineering College \(SJEC\), Vamanjoor/i,
    })
    expect(option).toBeInTheDocument()

    fireEvent.mouseDown(option)
    expect(onChange).toHaveBeenCalledWith('St. Joseph Engineering College (SJEC), Vamanjoor')
  })

  it('reverts unrecognized input in strict mode (allowCustom=false)', () => {
    function ControlledStrict() {
      const [val, setVal] = useState('Sahyadri College of Engineering & Management (SCEM), Adyar')
      return (
        <SearchableCombobox
          value={val}
          onChange={setVal}
          options={MANGALORE_SCHOOL_OPTIONS}
          allowCustom={false}
        />
      )
    }

    render(<ControlledStrict />)
    const input = screen.getByRole('combobox')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Nonexistent External University' } })
    expect(screen.getByText('No matching options found')).toBeInTheDocument()

    fireEvent.blur(input)
    expect(input).toHaveValue('Sahyadri College of Engineering & Management (SCEM), Adyar')
  })

  it('supports custom fallback entry when allowCustom=true', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        value=""
        onChange={onChange}
        options={[{ value: 'Computer Science' }, { value: 'Data Science' }]}
        allowCustom
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Quantum Computing' } })

    const customOption = screen.getByRole('option', { name: /Use “Quantum Computing”/i })
    fireEvent.mouseDown(customOption)
    expect(onChange).toHaveBeenCalledWith('Quantum Computing')
  })

  it('supports keyboard navigation with ArrowDown and Enter', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        value=""
        onChange={onChange}
        options={[{ value: 'B.E. / B.Tech' }, { value: 'B.C.A.' }]}
        allowCustom={false}
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onChange).toHaveBeenCalledWith('B.C.A.')
  })
})

describe('education offerings helpers', () => {
  it('returns specializations tailored to the selected degree', () => {
    const bcaSpecs = getSpecializationOptionsForDegree('B.C.A.').map((o) => o.value)
    expect(bcaSpecs).toContain('Cloud Computing & Cyber Security')
    expect(bcaSpecs).not.toContain('Mechanical Engineering')

    const beSpecs = getSpecializationOptionsForDegree('B.E. / B.Tech').map((o) => o.value)
    expect(beSpecs).toContain('Information Science & Engineering (ISE)')
    expect(beSpecs).toContain('Mechanical Engineering')
  })

  it('clears incompatible specialization when switching between known degrees', () => {
    expect(shouldClearSpecializationOnDegreeChange('B.C.A.', 'Mechanical Engineering')).toBe(true)
    expect(
      shouldClearSpecializationOnDegreeChange(
        'M.C.A.',
        'Artificial Intelligence & Machine Learning',
      ),
    ).toBe(false)
    expect(shouldClearSpecializationOnDegreeChange('Custom Degree', 'Mechanical Engineering')).toBe(
      false,
    )
  })
})
