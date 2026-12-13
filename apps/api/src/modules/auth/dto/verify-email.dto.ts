import { TokenField } from './fields.js';

export class VerifyEmailDto {
  @TokenField()
  token!: string;
}
