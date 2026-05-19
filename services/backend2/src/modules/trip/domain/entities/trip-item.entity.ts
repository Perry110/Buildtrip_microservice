import { utcInstantFromTripDayDateAndHhmm } from '../helpers/trip-instant.helper';
import { TimeSlotVO } from '../value-objects/time-slot.vo';

export interface TripItemProps {
  id: string;
  tripDayId: string;
  placeId: string;
  type: string;
  note?: string | null;
  sortOrder: number;
  timeSlot: TimeSlotVO;
  /** Canonical anchors for calendar / multi-view APIs (dual-write with `timeSlot`). */
  startAt: Date;
  endAt: Date;
}

export class TripItemEntity {
  private props: TripItemProps;

  constructor(props: TripItemProps) {
    this.props = {
      ...props,
      note: props.note ?? null,
    };
  }

  get id(): string {
    return this.props.id;
  }

  get tripDayId(): string {
    return this.props.tripDayId;
  }

  get placeId(): string {
    return this.props.placeId;
  }

  get type(): string {
    return this.props.type;
  }

  get note(): string | null | undefined {
    return this.props.note;
  }

  get sortOrder(): number {
    return this.props.sortOrder;
  }

  get timeSlot(): TimeSlotVO {
    return this.props.timeSlot;
  }

  get startAt(): Date {
    return this.props.startAt;
  }

  get endAt(): Date {
    return this.props.endAt;
  }

  changeTime(dayDate: string, startTime: string, endTime: string): void {
    const slot = new TimeSlotVO(startTime, endTime);
    this.props.timeSlot = slot;
    this.props.startAt = utcInstantFromTripDayDateAndHhmm(dayDate, slot.startTime);
    this.props.endAt = utcInstantFromTripDayDateAndHhmm(dayDate, slot.endTime);
  }

  /** When `trip_day.date` changes, keep HH:mm and re-anchor instants. */
  resyncInstantFromDayDate(dayDate: string): void {
    const ts = this.props.timeSlot;
    this.props.startAt = utcInstantFromTripDayDateAndHhmm(dayDate, ts.startTime);
    this.props.endAt = utcInstantFromTripDayDateAndHhmm(dayDate, ts.endTime);
  }

  changePlace(placeId: string): void {
    this.props.placeId = placeId;
  }

  changeType(type: string): void {
    this.props.type = type;
  }

  changeNote(note?: string | null): void {
    this.props.note = note ?? null;
  }

  changeSortOrder(sortOrder: number): void {
    this.props.sortOrder = sortOrder;
  }

  toSnapshot(): TripItemProps {
    return {
      ...this.props,
    };
  }
}
