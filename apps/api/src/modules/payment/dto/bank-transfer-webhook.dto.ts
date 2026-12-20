import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class BankTransferWebhookDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  transactionId!: string;

  @IsInt()
  @Min(1)
  amount!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  transferContent!: string;
}