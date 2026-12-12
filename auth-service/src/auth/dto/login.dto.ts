import { IsEmail, IsString, Length } from 'class-validator';

export class LoginDto {
  @IsEmail()
  @Length(3, 255)
  email: string;

  @IsString()
  @Length(1, 128)
  password: string;
}
