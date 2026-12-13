import { EmailField, PasswordField } from './fields.js';

export class LoginDto {
  @EmailField()
  email!: string;

  @PasswordField()
  password!: string;
}
