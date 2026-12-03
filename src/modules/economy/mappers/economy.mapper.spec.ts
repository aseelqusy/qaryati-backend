import { EconomyMapper } from './economy.mapper';

describe('EconomyMapper', () => {
  let mapper: EconomyMapper;

  beforeEach(() => {
    mapper = new EconomyMapper({
      getOrThrow: jest.fn(),
    } as any);
  });

  it('toPaginated() preserves total and pagination metadata', () => {
    const result = mapper.toPaginated(
      {
        items: [{ id: 'activity-1' }, { id: 'activity-2' }],
        total: 25,
        page: 2,
        size: 10,
      },
      (item) => item,
    );

    expect(result).toEqual({
      items: [{ id: 'activity-1' }, { id: 'activity-2' }],
      total: 25,
      page: 2,
      size: 10,
    });
  });
});
