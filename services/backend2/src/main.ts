import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './core/filters/http-exception.filter';
import {
  LoggingInterceptor,
  TimeoutInterceptor,
  TransformInterceptor,
} from './common/interceptors';

/**
 * Apply Express / Nest middleware (CORS, body parsers, helmet…).
 */
function applyExpressMiddleware(
  app: INestApplication,
  configService: ConfigService,
): void {
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  app.enableCors({
    origin: isProduction ? true : true,
    credentials: true,
  });
}

/**
 * Register global Nest providers: pipes, filters, interceptors, route prefix.
 */
function setupGlobalAppConfig(
  app: INestApplication,
  configService: ConfigService,
): void {
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TimeoutInterceptor(15000),
    new TransformInterceptor(),
  );

  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  app.setGlobalPrefix(apiPrefix);
}

/**
 * Mount Swagger UI at `/api-docs`.
 */
function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('BuildTrip Backend API')
    .setDescription('REST API for BuildTrip planner, places & notifications')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');

  applyExpressMiddleware(app, configService);
  setupGlobalAppConfig(app, configService);
  setupSwagger(app);

  const port = configService.get<number>('PORT', 5002);
  await app.listen(port);

  console.log(`Application is running on: http://localhost:${port}/${apiPrefix}`);
  console.log(`API docs: http://localhost:${port}/api-docs`);
}

bootstrap();
