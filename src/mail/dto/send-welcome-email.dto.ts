import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SendWelcomeEmailDto {
  @ApiProperty({
    description: 'Recipient email address',
    example: 'user@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Recipient first name',
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiPropertyOptional({
    description: 'Email subject',
    example: 'Welcome to our service',
  })
  @IsString()
  @IsOptional()
  subject?: string;

  @ApiPropertyOptional({
    description: 'Email content',
    example: 'Hello John, welcome to our service!',
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiProperty({
    description: 'Recipient password',
    example: 'securePassword123',
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}
