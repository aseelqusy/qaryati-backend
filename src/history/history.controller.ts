import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { HistoryService } from './history.service';

@Controller('villages/:villageId/history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get('overview')
  getOverview(@Param('villageId', ParseUUIDPipe) villageId: string) {
    return this.historyService.getOverview(villageId);
  }
}