export interface CreateUserInput {
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string;
}