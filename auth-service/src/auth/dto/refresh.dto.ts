import { IsString, Matches } from 'class-validator';

export class RefreshDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  refreshToken: string;
}
