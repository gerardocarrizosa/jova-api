import { DomainValidationError } from '@shared/domain/domain-error';

import { Modifier } from './modifier';

describe('Modifier', () => {
  it('creates a modifier with options', () => {
    const modifier = Modifier.create({
      name: 'Tipo de leche',
      selectionType: 'single',
      required: true,
      active: true,
      options: [
        { name: 'Entera', priceCents: 0 },
        { name: 'Almendra', priceCents: 1500 },
      ],
    });

    expect(modifier.name).toBe('Tipo de leche');
    expect(modifier.selectionType).toBe('single');
    expect(modifier.required).toBe(true);
    expect(modifier.options).toHaveLength(2);
    expect(modifier.options[0].sortOrder).toBe(0);
    expect(modifier.options[1].sortOrder).toBe(1);
  });

  it('rejects an empty option list', () => {
    expect(() =>
      Modifier.create({
        name: 'Vacío',
        selectionType: 'single',
        required: false,
        active: true,
        options: [],
      }),
    ).toThrow(DomainValidationError);
  });

  it('rejects an invalid selectionType', () => {
    expect(() =>
      Modifier.create({
        name: 'Invalid',
        selectionType: 'triple' as 'single',
        required: false,
        active: true,
        options: [{ name: 'A', priceCents: 0 }],
      }),
    ).toThrow(DomainValidationError);
  });

  it('rejects duplicate option names', () => {
    expect(() =>
      Modifier.create({
        name: 'Dup',
        selectionType: 'single',
        required: false,
        active: true,
        options: [
          { name: 'A', priceCents: 0 },
          { name: 'a', priceCents: 100 },
        ],
      }),
    ).toThrow(DomainValidationError);
  });

  it('rejects negative option prices', () => {
    expect(() =>
      Modifier.create({
        name: 'Neg',
        selectionType: 'single',
        required: false,
        active: true,
        options: [{ name: 'A', priceCents: -100 }],
      }),
    ).toThrow(DomainValidationError);
  });
});
