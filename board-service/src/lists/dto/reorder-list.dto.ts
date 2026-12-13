import { IsInt, Min, Max } from 'class-validator';

export class ReorderListDto {
  @IsInt()
  @Min(0)
  @Max(100000)
  targetIndex: number;

  @IsInt()
  @Min(1)
  expectedVersion: number;
}
