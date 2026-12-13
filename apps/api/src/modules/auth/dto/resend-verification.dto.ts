import { EmailField } from './fields.js';

export class ResendVerificationDto {
  @EmailField()
  email!: string;
}
