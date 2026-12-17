import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SupabaseService } from './supabase/supabase.service';
import { ServicesController } from './services/services.controller';
import { PackagesController } from './packages/packages.controller';
import { BookingsController } from './bookings/bookings.controller';
import { AdminController } from './admin/admin.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
controllers: [ServicesController, PackagesController, BookingsController, AdminController],
  providers: [SupabaseService],
})
export class AppModule {}