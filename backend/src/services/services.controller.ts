import { Controller, Get, InternalServerErrorException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Controller('services')
export class ServicesController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async list() {
    const { data, error } = await this.supabase.client
      .from('services')
      .select('*')
      .eq('active', true)
      .order('sort_order');

    if (error) {
      console.error(error);
      throw new InternalServerErrorException('Could not load services');
    }
    return data;
  }
}