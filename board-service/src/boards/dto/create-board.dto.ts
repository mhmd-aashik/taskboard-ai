import {
  IsString,
  IsOptional,
  Length,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateBoardDto {
  @IsString()
  @Length(1, 100)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  background?: string;
}
