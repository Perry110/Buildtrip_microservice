import { TripDomainError } from './trip-domain.error';

export class TripPlaceDestinationMismatchError extends TripDomainError {
  constructor(message = 'place_destination_mismatch') {
    super(message, 400, 'Bad Request');
    this.name = 'TripPlaceDestinationMismatchError';
  }
}
