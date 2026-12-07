
import { validate } from 'class-validator';

import { CreateSourceDto } from './create-source.dto';
import { UpdateSourceDto } from './update-source.dto';

describe('Source DTO Validation', () => {
  function createDto(
    overrides: Partial<CreateSourceDto> = {},
  ): CreateSourceDto {
    return Object.assign(new CreateSourceDto(), {
      title: 'Population Census',
      sourceType: 'report',
      reliability: 5,
      ...overrides,
    });
  }

  it('should accept a valid source', async () => {
    const errors = await validate(createDto());

    expect(errors).toHaveLength(0);
  });

  it.each([0, -1, 6, 2.5])(
    'should reject invalid reliability %s',
    async (reliability) => {
      const errors = await validate(
        createDto({ reliability }),
      );

      expect(
        errors.some(
          (error) => error.property === 'reliability',
        ),
      ).toBe(true);
    },
  );

  it.each(['', '   '])(
    'should reject empty title "%s"',
    async (title) => {
      const errors = await validate(
        createDto({ title }),
      );

      expect(
        errors.some(
          (error) => error.property === 'title',
        ),
      ).toBe(true);
    },
  );

  it('should reject a future publication year', async () => {
    const errors = await validate(
      createDto({
        year: new Date().getFullYear() + 1,
      }),
    );

    expect(
      errors.some(
        (error) => error.property === 'year',
      ),
    ).toBe(true);
  });

  it('should reject an invalid URL', async () => {
    const errors = await validate(
      createDto({ url: 'invalid-url' }),
    );

    expect(
      errors.some(
        (error) => error.property === 'url',
      ),
    ).toBe(true);
  });

  it('should accept a valid URL', async () => {
    const errors = await validate(
      createDto({
        url: 'https://example.com/report',
      }),
    );

    expect(errors).toHaveLength(0);
  });

  it('should reject an empty source type', async () => {
    const errors = await validate(
      createDto({ sourceType: '' }),
    );

    expect(
      errors.some(
        (error) => error.property === 'sourceType',
      ),
    ).toBe(true);
  });

  it('should accept a partial update', async () => {
    const dto = Object.assign(new UpdateSourceDto(), {
      reliability: 4,
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('should allow clearing optional source fields', async () => {
    const dto = Object.assign(new UpdateSourceDto(), {
      author: null,
      publisher: null,
      year: null,
      url: null,
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('should reject invalid reliability on update', async () => {
    const dto = Object.assign(new UpdateSourceDto(), {
      reliability: 10,
    });

    const errors = await validate(dto);

    expect(
      errors.some(
        (error) => error.property === 'reliability',
      ),
    ).toBe(true);
  });
});
