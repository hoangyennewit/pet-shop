import { PasswordField, TokenField } from './fields.js';

export class ResetPasswordDto {
  @TokenField()
  token!: string;

  @PasswordField()
  newPassword!: string;
}
