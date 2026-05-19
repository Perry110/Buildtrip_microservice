import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/decorators';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import type { JwtUserPayload } from '../../../auth/services/jwt-token.service';
import { AddFavouriteUseCase } from '../../application/use-cases/add-favourite.use-case';
import { GetFavouritePlaceIdsUseCase } from '../../application/use-cases/get-favourite-place-ids.use-case';
import { GetFavouriteStatusUseCase } from '../../application/use-cases/get-favourite-status.use-case';
import { ListFavouritePlacesUseCase } from '../../application/use-cases/list-favourite-places.use-case';
import { RemoveFavouriteUseCase } from '../../application/use-cases/remove-favourite.use-case';

@ApiTags('Place Favourites')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Unauthorized' })
export class PlaceFavouriteController {
  constructor(
    private readonly listFavouritePlacesUseCase: ListFavouritePlacesUseCase,
    private readonly getFavouritePlaceIdsUseCase: GetFavouritePlaceIdsUseCase,
    private readonly getFavouriteStatusUseCase: GetFavouriteStatusUseCase,
    private readonly addFavouriteUseCase: AddFavouriteUseCase,
    private readonly removeFavouriteUseCase: RemoveFavouriteUseCase,
  ) {}

  @Get('account/favourite-places')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List current user favourite places (paginated)' })
  listMyFavourites(
    @CurrentUser() user: JwtUserPayload,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.listFavouritePlacesUseCase.execute({
      userId: user.id,
      page: Number(page) || 1,
      limit: Math.min(Number(limit) || 20, 100),
    });
  }

  @Get('account/favourite-place-ids')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List place ids favourited by current user' })
  listMyFavouriteIds(@CurrentUser() user: JwtUserPayload) {
    return this.getFavouritePlaceIdsUseCase.execute({ userId: user.id });
  }

  @Get('places/:placeId/favourite')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check if place is favourited by current user' })
  @ApiParam({ name: 'placeId', type: String, format: 'uuid' })
  getFavouriteStatus(
    @Param('placeId', new ParseUUIDPipe()) placeId: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.getFavouriteStatusUseCase.execute({
      userId: user.id,
      placeId,
    });
  }

  @Post('places/:placeId/favourite')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add place to favourites (restores if soft-deleted)' })
  @ApiParam({ name: 'placeId', type: String, format: 'uuid' })
  addFavourite(
    @Param('placeId', new ParseUUIDPipe()) placeId: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.addFavouriteUseCase.execute({ userId: user.id, placeId });
  }

  @Delete('places/:placeId/favourite')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-remove place from favourites' })
  @ApiParam({ name: 'placeId', type: String, format: 'uuid' })
  @ApiNoContentResponse({ description: 'Removed successfully' })
  async removeFavourite(
    @Param('placeId', new ParseUUIDPipe()) placeId: string,
    @CurrentUser() user: JwtUserPayload,
  ): Promise<void> {
    await this.removeFavouriteUseCase.execute({ userId: user.id, placeId });
  }
}
