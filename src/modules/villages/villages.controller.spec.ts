import { Test, TestingModule } from '@nestjs/testing';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';

describe('VillagesController', () => {
  let controller: VillagesController;

  beforeEach(async () => {
    const mockService = {
      findAll: jest.fn(),
      findNearbyVillages: jest.fn(),
      searchVillagesByName: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VillagesController],
      providers: [{ provide: VillagesService, useValue: mockService }],
    }).compile();

    controller = module.get<VillagesController>(VillagesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});