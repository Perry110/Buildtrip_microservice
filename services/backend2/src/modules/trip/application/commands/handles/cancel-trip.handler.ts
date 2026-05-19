export interface CancelTripCommand {
  tripId: string;
  userId: string;
}

export abstract class CancelTripHandler {
  abstract execute(command: CancelTripCommand): Promise<void>;
}
