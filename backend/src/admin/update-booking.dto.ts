import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateBookingDto {
  @IsOptional() @IsIn(['new', 'confirmed', 'done', 'cancelled'])
  status?: string;

  @IsOptional() @IsInt() @Min(0)
  final_price_sar?: number;

  @IsOptional() @IsString() @MaxLength(100)
  therapist_name?: string;

  @IsOptional() @IsBoolean()
  paid?: boolean;

  @IsOptional() @IsString() @MaxLength(2000)
  admin_notes?: string;
}