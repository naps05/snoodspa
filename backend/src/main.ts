import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Reject anything that breaks the rules in create-booking.dto.ts
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Let the Angular site (running on port 4200) talk to this API
  const extra = (process.env.FRONTEND_URL ?? '').split(',').map((u) => u.trim()).filter(Boolean);
app.enableCors({ origin: ['http://localhost:4200', ...extra] });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();