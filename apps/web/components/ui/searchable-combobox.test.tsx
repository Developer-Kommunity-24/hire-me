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

  it('supports selecting Other to type an unlisted college name', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        value=""
        onChange={onChange}
        options={MANGALORE_SCHOOL_OPTIONS}
        allowCustom
        otherOptionLabel="Other (college not listed)"
        otherPlaceholder="Type your college / university name..."
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)

    const otherOption = screen.getByRole('option', { name: /Other \(college not listed\)/i })
    fireEvent.mouseDown(otherOption)

    expect(input).toHaveAttribute('placeholder', 'Type your college / university name...')
    fireEvent.change(input, { target: { value: 'Manipal Institute of Technology' } })
    expect(onChange).toHaveBeenLastCalledWith('Manipal Institute of Technology')
  })

  it('auto-selects Other when typing an unlisted college name without requiring an extra click', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        value=""
        onChange={onChange}
        options={MANGALORE_SCHOOL_OPTIONS}
        allowCustom
        otherOptionLabel="Other (college not listed)"
        otherPlaceholder="Type your college / university name..."
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)

    // Fixed Other option is immediately visible in the footer
    expect(
      screen.getByRole('option', { name: /Other \(college not listed\)/i }),
    ).toBeInTheDocument()

    // Typing an unlisted college automatically chooses Other and updates the value
    fireEvent.change(input, { target: { value: 'RV College of Engineering' } })
    expect(onChange).toHaveBeenLastCalledWith('RV College of Engineering')
    expect(
      screen.getByRole('option', { name: /Other: “RV College of Engineering”/i }),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('auto-selects Other when typing an unlisted college name without requiring an extra click', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        value=""
        onChange={onChange}
        options={MANGALORE_SCHOOL_OPTIONS}
        allowCustom
        otherOptionLabel="Other (college not listed)"
        otherPlaceholder="Type your college / university name..."
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)

    // Fixed Other option is immediately visible in the footer
    expect(
      screen.getByRole('option', { name: /Other \(college not listed\)/i }),
    ).toBeInTheDocument()

    // Typing an unlisted college automatically chooses Other and updates the value
    fireEvent.change(input, { target: { value: 'RV College of Engineering' } })
    expect(onChange).toHaveBeenLastCalledWith('RV College of Engineering')
    expect(
      screen.getByRole('option', { name: /Other: “RV College of Engineering”/i }),
    ).toHaveAttribute('aria-selected', 'true')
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
    expect(beSpecs).toContain('Computer Science & Engineering (CSE - ICB)')
    expect(beSpecs).toContain('Mechanical Engineering')
  })

  it('finds CSE (ICB) specialization by keyword/abbreviation in SearchableCombobox', () => {
    const onChange = vi.fn()
    render(
      <SearchableCombobox
        value=""
        onChange={onChange}
        options={getSpecializationOptionsForDegree('B.E. / B.Tech')}
        allowCustom
        otherOptionLabel="Other (enter custom specialization)"
      />,
    )

    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'cse(icb)' } })

    const option = screen.getByRole('option', {
      name: /Computer Science & Engineering \(CSE - ICB\)/i,
    })
    expect(option).toBeInTheDocument()

    fireEvent.mouseDown(option)
    expect(onChange).toHaveBeenCalledWith('Computer Science & Engineering (CSE - ICB)')
  })

  it('keeps unique fallback specializations when no degree is specified', () => {
    const fallbackSpecs = getSpecializationOptionsForDegree('').map((o) => o.value)
    expect(fallbackSpecs).toContain('Computer Science & Engineering (CSE - ICB)')
    expect(new Set(fallbackSpecs).size).toBe(fallbackSpecs.length)
  })

  it('clears incompatible specialization when switching between known degrees', () => {
    expect(shouldClearSpecializationOnDegreeChange('B.C.A.', 'Mechanical Engineering')).toBe(true)
    expect(
      shouldClearSpecializationOnDegreeChange(
        'B.C.A.',
        'Computer Science & Engineering (CSE - ICB)',
      ),
    ).toBe(true)
    expect(
      shouldClearSpecializationOnDegreeChange(
        'M.Tech',
        'Computer Science & Engineering (CSE - ICB)',
      ),
    ).toBe(false)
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
