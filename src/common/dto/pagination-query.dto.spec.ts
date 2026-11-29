import { ValidationPipe } from '@nestjs/common';
import { PaginationQueryDto } from './pagination-query.dto';

describe('PaginationQueryDto', () => {
  const pipe = new ValidationPipe({ transform: true });

  const parse = (value: Record<string, unknown>) =>
    pipe.transform(value, {
      type: 'query',
      metatype: PaginationQueryDto,
    }) as Promise<PaginationQueryDto>;

  it('applies page=1 and size=20 by default', async () => {
    const dto = await parse({});

    expect(dto).toBeInstanceOf(PaginationQueryDto);
    expect(dto.page).toBe(1);
    expect(dto.size).toBe(20);
    expect(dto.offset).toBe(0);
  });

  it('converts query strings into numbers', async () => {
    const dto = await parse({ page: '3', size: '50' });

    expect(dto.page).toBe(3);
    expect(dto.size).toBe(50);
    expect(dto.offset).toBe(100);
  });

  it('accepts the maximum page size of 100', async () => {
    const dto = await parse({ size: '100' });

    expect(dto.size).toBe(100);
  });

  it.each([
    ['page below the minimum', { page: '0' }],
    ['negative page', { page: '-1' }],
    ['non-numeric page', { page: 'abc' }],
    ['fractional page', { page: '1.5' }],
    ['size below the minimum', { size: '0' }],
    ['size above the cap', { size: '101' }],
    ['non-numeric size', { size: 'twenty' }],
    ['fractional size', { size: '2.5' }],
    ['page that would overflow the offset', { page: '90071992547410' }],
  ])('rejects %s', async (_label, query) => {
    await expect(parse(query)).rejects.toBeInstanceOf(Error);
  });
});
