import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { SocialProvider } from '../social-accounts.constants.js';

/** Liên kết giữa một user và một tài khoản Google (hoặc nhà cung cấp khác). */
@Entity('social_accounts')
export class SocialAccount {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ type: 'enum', enum: SocialProvider, enumName: 'social_provider' })
  provider!: SocialProvider;

  /** "sub" của Google: ID cố định, KHÔNG đổi dù người dùng đổi email. */
  @Column({ name: 'provider_user_id', type: 'varchar', length: 255 })
  providerUserId!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
