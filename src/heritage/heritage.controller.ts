import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { HeritageService } from './heritage.service';

@Controller('api/v1/villages/:villageId')
export class HeritageController {
  constructor(private readonly heritageService: HeritageService) {}

  @Get('landmarks')
  listLandmarks(@Param('villageId', ParseUUIDPipe) villageId: string) {
    return this.heritageService.listLandmarks(villageId);
  }

  @Get('heritage-items')
  listHeritageItems(@Param('villageId', ParseUUIDPipe) villageId: string) {
    return this.heritageService.listHeritageItems(villageId);
  }
}