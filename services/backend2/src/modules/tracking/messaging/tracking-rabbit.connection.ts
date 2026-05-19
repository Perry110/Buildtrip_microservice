import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect } from 'amqplib';
import type { RabbitMqConfig } from '../../../core/config/rabbitmq.config';

export type AmqpChannelLike = {
  assertExchange: (
    exchange: string,
    type: string,
    options: { durable: boolean },
  ) => Promise<unknown>;
  assertQueue: (queue: string, options: { durable: boolean }) => Promise<unknown>;
  bindQueue: (queue: string, exchange: string, routingKey: string) => Promise<unknown>;
  prefetch: (count: number) => Promise<unknown>;
  consume: (
    queue: string,
    handler: (msg: { content: Buffer } | null) => void,
    options: { noAck: boolean },
  ) => Promise<{ consumerTag: string }>;
  ack: (msg: { content: Buffer }) => void;
  nack: (msg: { content: Buffer }, allUpTo: boolean, requeue: boolean) => void;
  cancel: (consumerTag: string) => Promise<void>;
  publish: (
    exchange: string,
    routingKey: string,
    content: Buffer,
    options?: { persistent?: boolean; contentType?: string },
  ) => boolean;
  close: () => Promise<void>;
};

type AmqpConnectionLike = {
  createChannel: () => Promise<AmqpChannelLike>;
  close: () => Promise<void>;
  on: (event: string, handler: (err: Error) => void) => void;
};

@Injectable()
export class TrackingRabbitConnection implements OnModuleDestroy {
  private readonly logger = new Logger(TrackingRabbitConnection.name);
  private connection?: AmqpConnectionLike;
  private channel?: AmqpChannelLike;

  constructor(private readonly configService: ConfigService) {}

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      /* ignore */
    }
  }

  isEnabled(): boolean {
    const mq = this.configService.get<RabbitMqConfig>('rabbitmq');
    return Boolean(mq?.host?.trim());
  }

  async getChannel(): Promise<{ channel: AmqpChannelLike; mq: RabbitMqConfig } | null> {
    const mq = this.configService.get<RabbitMqConfig>('rabbitmq');
    if (!mq?.host?.trim()) {
      return null;
    }

    const url = `amqp://${encodeURIComponent(mq.user)}:${encodeURIComponent(
      mq.password,
    )}@${mq.host}:${mq.port}/`;

    if (!this.connection) {
      const conn = (await connect(url)) as unknown as AmqpConnectionLike;
      this.connection = conn;
      conn.on('error', (err: Error) => {
        this.logger.warn(`RabbitMQ tracking connection error: ${err.message}`);
        this.connection = undefined;
        this.channel = undefined;
      });
    }

    const conn = this.connection;
    if (!conn) {
      return null;
    }

    if (!this.channel) {
      this.channel = (await conn.createChannel()) as unknown as AmqpChannelLike;
      await this.channel.assertExchange(mq.trackingExchange, 'topic', {
        durable: true,
      });
    }

    return { channel: this.channel, mq };
  }
}
