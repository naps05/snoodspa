import { Type } from 'class-transformer';
import {
  IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString,
  IsUUID, IsUrl, Matches, Max, MaxLength, Min,
} from 'class-validator';

export class CreateBookingDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  guest_name: string;

  @Matches(/^\+?[0-9\s-]{8,16}$/, { message: 'phone must be a valid phone number' })
  phone: string;

  @IsString() @IsNotEmpty() @MaxLength(100)
  area: string;

  @IsOptional() @IsString() @MaxLength(300)
  address?: string;

  @IsOptional() @IsUrl() @MaxLength(500)
  map_link?: string;

  @IsOptional() @IsString() @MaxLength(1000)
  guest_notes?: string;

  @IsOptional() @IsUUID()
  service_id?: string;

  @IsOptional() @IsUUID()
  package_id?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20)
  people_count?: number;

  @IsDateString()
  preferred_at: string;

  @IsOptional() @IsDateString()
  alt_preferred_at?: string;

  @IsOptional() @IsIn(['any', 'female', 'male'])
  therapist_pref?: string;

  // Hidden spam trap: real guests never fill this in
  @IsOptional() @IsString()
  website?: string;
}