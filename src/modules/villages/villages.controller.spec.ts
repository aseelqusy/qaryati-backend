import { Test, TestingModule } from '@nestjs/testing';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';

describe('VillagesController', () => {
  let controller: VillagesController;

  beforeEach(async () => {
    const mockVillagesService = {
      create: jest.fn(),
      findNearby: jest.fn(),
      search: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VillagesController],
      providers: [{ provide: VillagesService, useValue: mockVillagesService }],
    }).compile();

    controller = module.get<VillagesController>(VillagesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});