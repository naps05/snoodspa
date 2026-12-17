import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

// Two ways to find a booking. Both need the name on the booking, plus ONE of:
//   - the 6-character reference, or
//   - the phone number used on the booking
export class LookupDto {
  @IsOptional()
  @Matches(/^[a-fA-F0-9]{6}$/, { message: 'reference must be 6 letters or numbers' })
  ref?: string;

  @IsOptional()
  @Matches(/^\+?[0-9\s-]{8,16}$/, { message: 'phone must be a valid phone number' })
  phone?: string;

  @IsString() @MinLength(3) @MaxLength(100)
  name: string;
}