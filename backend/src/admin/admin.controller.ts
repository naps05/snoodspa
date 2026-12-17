import {
  BadRequestException, Body, Controller, Get,
  InternalServerErrorException, NotFoundException,
  Param, ParseUUIDPipe, Patch, Query, UseGuards,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { AdminGuard } from './admin.guard';
import { UpdateBookingDto } from './update-booking.dto';

const STATUSES = ['new', 'confirmed', 'done', 'cancelled'];

@UseGuards(AdminGuard)
@Controller('admin/bookings')
export class AdminController {
  constructor(private readonly supabase: SupabaseService) {}

  // The request list, newest first. Optional: ?status=new
  @Get()
  async list(@Query('status') status?: string) {
    if (status && !STATUSES.includes(status)) {
      throw new BadRequestException('Unknown status');
    }
    let query = this.supabase.client
      .from('booking_requests')
      .select('*, services(name_en, name_ar, price_sar), packages(name_en, price_sar)')
      .order('created_at', { ascending: false });
    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) {
      console.error(error);
      throw new InternalServerErrorException('Could not load requests');
    }
    return data;
  }

  // One request with full details
  @Get(':id')
  async one(@Param('id', new ParseUUIDPipe()) id: string) {
    const { data, error } = await this.supabase.client
      .from('booking_requests')
      .select('*, services(*), packages(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error(error);
      throw new InternalServerErrorException('Could not load request');
    }
    if (!data) throw new NotFoundException();
    return data;
  }

  // Confirm, cancel, add notes, set price, and so on
  @Patch(':id')
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateBookingDto,
  ) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    const { data, error } = await this.supabase.client
      .from('booking_requests')
      .update(dto)
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) {
      console.error(error);
      throw new InternalServerErrorException('Could not update request');
    }
    if (!data) throw new NotFoundException();
    return data;
  }
}