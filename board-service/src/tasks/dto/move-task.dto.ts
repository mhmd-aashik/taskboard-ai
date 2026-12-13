import { IsUUID, IsInt, Min, Max } from 'class-validator';

export class MoveTaskDto {
  @IsUUID()
  targetListId: string;

  @IsInt()
  @Min(0)
  @Max(100000)
  targetIndex: number;

  @IsInt()
  @Min(1)
  expectedVersion: number;
}
