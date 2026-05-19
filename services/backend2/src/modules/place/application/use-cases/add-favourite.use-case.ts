import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PLACE_FAVOURITE_REPOSITORY } from '../favourite.di-token';
import type { PlaceFavouriteRepositoryPort } from '../ports/place-favourite-repository.port';

export interface AddFavouriteCommand {
  userId: string;
  placeId: string;
}

@Injectable()
export class AddFavouriteUseCase {
  constructor(
    @Inject(PLACE_FAVOURITE_REPOSITORY)
    private readonly favouriteRepository: PlaceFavouriteRepositoryPort,
  ) {}

  async execute(command: AddFavouriteCommand) {
    const place = await this.favouriteRepository.findVisiblePlaceById(
      command.placeId,
    );
    if (!place) {
      throw new NotFoundException('place_not_found');
    }

    const existing = await this.favouriteRepository.findByUserAndPlace(
      command.userId,
      command.placeId,
      true,
    );

    if (!existing) {
      const created = this.favouriteRepository.create(
        command.userId,
        command.placeId,
      );
      const saved = await this.favouriteRepository.save(created);
      return {
        placeId: command.placeId,
        favourited: true,
        favouriteId: saved.id,
      };
    }

    if (!existing.deletedAt) {
      throw new ConflictException('place_already_favourited');
    }

    await this.favouriteRepository.restore(existing.id);
    return {
      placeId: command.placeId,
      favourited: true,
      favouriteId: existing.id,
    };
  }
}
