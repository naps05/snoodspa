import {
  BadRequestException, Body, Controller, Get, Headers, HttpCode, HttpException,
  HttpStatus, InternalServerErrorException, Ip, NotFoundException, Param, Post,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateBookingDto } from './create-booking.dto';
import { LookupDto } from './lookup.dto';

// Simple limit on "find my booking" tries: 8 per 15 minutes per visitor
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_TRIES = 8;
const WINDOW_MS = 15 * 60 * 1000;

function tooMany(key: string) {
  const now = Date.now();
  if (attempts.size > 1000) {
    for (const [k, v] of attempts) if (v.resetAt < now) attempts.delete(k);
  }
  const rec = attempts.get(key);
  if (!rec || rec.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  rec.count++;
  return rec.count > MAX_TRIES;
}

// "Francisco  SANTOS" -> ['francisco', 'santos']
function words(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
}

// Last 9 digits of a phone number, ignoring spaces, dashes and +
function last9(text: string) {
  return text.replace(/\D/g, '').slice(-9);
}

// A joined row can come back as one object or a one-item list; read either
type Named = { name_en: string } | { name_en: string }[] | null | undefined;
function nameOf(x: Named) {
  const one = Array.isArray(x) ? x[0] : x;
  return one?.name_en ?? '';
}

@Controller('bookings')
export class BookingsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Post()
  async create(@Body() dto: CreateBookingDto) {
    const { website, ...booking } = dto;

    // Spam trap filled in: pretend it worked, save nothing
    if (website) return { received: true };

    // A request must be for a service OR a package, not both or neither
    if (!!booking.service_id === !!booking.package_id) {
      throw new BadRequestException('Choose either a service or a package');
    }

    const { data, error } = await this.supabase.client
      .from('booking_requests')
      .insert(booking)
      .select('public_token')
      .single();

    if (error || !data) {
      console.error(error);
      throw new InternalServerErrorException('Could not save your request');
    }

    // The token is the guest's private link to their own booking status
    return { received: true, token: data.public_token };
  }

  // "Find my booking": the name on the booking must match, AND either the reference
  // code or the phone number. Returns only the private link token.
  @Post('lookup')
  @HttpCode(200)
  async lookup(
    @Body() dto: LookupDto,
    @Headers('x-forwarded-for') forwarded: string | undefined,
    @Ip() ip: string,
  ) {
    if (!dto.ref && !dto.phone) {
      throw new BadRequestException('Enter your reference or your phone number');
    }

    const key = (forwarded?.split(',')[0] ?? ip ?? 'unknown').trim();
    if (tooMany(key)) {
      throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
    }

    const typed = words(dto.name);
    const nameMatches = (stored: string) => {
      const w = words(stored);
      return typed.length > 0 && typed.every((t) => w.includes(t));
    };

    if (dto.ref) {
      const { data, error } = await this.supabase.client
        .from('booking_requests')
        .select('public_token, guest_name')
        .like('public_token', `${dto.ref.toLowerCase()}%`)
        .limit(5);
      if (error) {
        console.error(error);
        throw new InternalServerErrorException('Could not look up your booking');
      }
      const hit = (data ?? []).find((row) => nameMatches(row.guest_name));
      if (!hit) throw new NotFoundException();
      return { token: hit.public_token };
    }

    // Phone mode: compare the last 9 digits, so 0501234567, +966 50 123 4567
    // and 966501234567 all count as the same number
    const typedPhone = last9(dto.phone ?? '');
    if (typedPhone.length < 9) throw new BadRequestException('Invalid phone number');

    const { data, error } = await this.supabase.client
      .from('booking_requests')
      .select('public_token, guest_name, phone, status, preferred_at, services(name_en), packages(name_en)')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) {
      console.error(error);
      throw new InternalServerErrorException('Could not look up your booking');
    }

    // Every booking that matches, newest first
    const hits = (data ?? []).filter(
      (row) => nameMatches(row.guest_name) && last9(row.phone) === typedPhone,
    );
    if (hits.length === 0) throw new NotFoundException();

    // One booking: go straight to it. Several (a repeat guest): let them choose.
    if (hits.length === 1) return { token: hits[0].public_token };
    return {
      matches: hits.slice(0, 10).map((row) => ({
        token: row.public_token,
        name: nameOf(row.services) || nameOf(row.packages),
        preferred_at: row.preferred_at,
        status: row.status,
      })),
    };
  }

  // What a guest may see: status and booking basics only.
  // Never the phone, address, guest notes or private admin notes.
  @Get('status/:token')
  async status(@Param('token') token: string) {
    if (!/^[a-f0-9]{32}$/.test(token)) throw new NotFoundException();

    const { data, error } = await this.supabase.client
      .from('booking_requests')
      .select(
        'status, preferred_at, people_count, final_price_sar, therapist_name, ' +
          'services(name_en, name_ar, price_sar), packages(name_en, price_sar)',
      )
      .eq('public_token', token)
      .maybeSingle();

    if (error) {
      console.error(error);
      throw new InternalServerErrorException('Could not load your booking');
    }
    if (!data) throw new NotFoundException();
    return data;
  }
}