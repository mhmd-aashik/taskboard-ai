import { IsEmail, IsString, Length } from 'class-validator';

export class RegisterDto {
  @IsString()
  @Length(2, 100)
  name: string;

  @IsEmail()
  @Length(3, 255)
  email: string;

  @IsString()
  @Length(8, 128)
  password: string;
}
