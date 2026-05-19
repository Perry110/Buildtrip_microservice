import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { TrackingPostDto } from './dto/tracking-post.dto';
import { TrackingService } from './tracking.service';

@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async track(@Body() body: TrackingPostDto): Promise<{ accepted: boolean }> {
    await this.trackingService.enqueue(body);
    return { accepted: true };
  }
}
