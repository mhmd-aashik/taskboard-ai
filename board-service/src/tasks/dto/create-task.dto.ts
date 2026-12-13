import { Transform } from 'class-transformer';

import {
  IsString,
  Length,
  MaxLength,
  IsIn,
  IsISO8601,
  ValidateIf,
} from 'class-validator';

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export class CreateTaskDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  title: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(TASK_PRIORITIES)
  priority?: TaskPriority;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsISO8601({ strict: true, strictSeparator: true })
  dueDate?: string | null;
}
