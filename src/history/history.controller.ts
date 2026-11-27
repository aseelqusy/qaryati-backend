import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { HistoryService } from './history.service';



@Controller()
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get('villages/:villageId/history/overview')
  getOverview(@Param('villageId', ParseUUIDPipe) villageId: string) {
    return this.historyService.getOverview(villageId);
  }

  @Get('api/v1/villages/:villageId/historical-events')
  listHistoricalEvents(@Param('villageId', ParseUUIDPipe) villageId: string) {
    return this.historyService.listHistoricalEvents(villageId);
  }
}