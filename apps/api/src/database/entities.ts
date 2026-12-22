import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import type { DiscountType, OrderStatus, PaymentMethod, PaymentStatus, ProductSectionDto, ProductType, Role, Species } from '@pet-shop/shared';

// Lưu ý ESM: các thuộc tính quan hệ dùng Relation<> để metadata decorator không tham chiếu lớp khai báo sau.

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 254, unique: true }) email: string;
  @Column({ type: 'varchar', length: 100 }) fullName: string;
  @Column({ type: 'varchar', length: 20, nullable: true }) phone: string | null;
  @Column({ type: 'varchar', length: 255 }) passwordHash: string;
  @Column({ type: 'varchar', length: 20, default: 'customer' }) role: Role;
  @Column({ type: 'boolean', default: false }) emailVerified: boolean;
  @Column({ type: 'boolean', default: true }) active: boolean;
  @Column({ type: 'int', default: 0 }) failedLogins: number;
  @Column({ type: 'timestamptz', nullable: true }) lockedUntil: Date | null;
  /** "sub" của tài khoản Google đã liên kết. */
  @Column({ type: 'varchar', length: 255, nullable: true, unique: true }) googleSub: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt: Date;
}

@Entity('addresses')
export class Address {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column({ type: 'uuid' }) userId: string;
  @Column({ type: 'varchar', length: 30, default: 'Nhà' }) label: string;
  @Column({ type: 'varchar', length: 100 }) name: string;
  @Column({ type: 'varchar', length: 20 }) phone: string;
  @Column({ type: 'varchar', length: 300 }) address: string;
  @Column({ type: 'double precision', nullable: true }) lat: number | null;
  @Column({ type: 'double precision', nullable: true }) lng: number | null;
  @Column({ type: 'boolean', default: false }) isDefault: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column({ type: 'uuid' }) userId: string;
  @Column({ type: 'varchar', length: 64, unique: true }) tokenHash: string;
  /** Mọi token xoay vòng từ cùng một lần đăng nhập chia sẻ familyId. */
  @Index() @Column({ type: 'uuid' }) familyId: string;
  @Column({ type: 'timestamptz' }) expiresAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) revokedAt: Date | null;
  /** true nếu bị thu hồi vì đã xoay vòng (khác với đăng xuất/phát hiện tái sử dụng). */
  @Column({ type: 'boolean', default: false }) rotated: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('otp_codes')
export class OtpCode {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', unique: true }) userId: string;
  @Column({ type: 'varchar', length: 64 }) codeHash: string;
  @Column({ type: 'timestamptz' }) expiresAt: Date;
  @Column({ type: 'int', default: 0 }) attempts: number;
  @Column({ type: 'timestamptz' }) lastSentAt: Date;
  /** Cửa sổ 1 giờ để giới hạn số lần gửi. */
  @Column({ type: 'timestamptz' }) windowStartedAt: Date;
  @Column({ type: 'int', default: 1 }) sentInWindow: number;
}

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 60, unique: true }) slug: string;
  @Column({ type: 'varchar', length: 100 }) name: string;
  @Column({ type: 'varchar', length: 16 }) emoji: string;
  @Column({ type: 'varchar', length: 300, default: '' }) description: string;
  @Column({ type: 'int', default: 0 }) position: number;
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 120, unique: true }) slug: string;
  @Column({ type: 'varchar', length: 200 }) name: string;
  @Column({ type: 'varchar', length: 100 }) brand: string;
  @Column({ type: 'varchar', length: 20 }) type: ProductType;
  @Index() @Column({ type: 'varchar', length: 10 }) species: Species;
  @Index() @Column({ type: 'uuid' }) categoryId: string;
  @ManyToOne(() => Category, { nullable: false })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<Category>;
  @Column({ type: 'varchar', length: 16 }) emoji: string;
  @Column({ type: 'jsonb', default: () => "'[]'" }) images: string[];
  @Column({ type: 'jsonb', default: () => "'[]'" }) sections: ProductSectionDto[];
  @Column({ type: 'boolean', default: true }) active: boolean;
  @OneToMany(() => ProductVariant, (v) => v.product, { cascade: true })
  variants: Relation<ProductVariant[]>;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('product_variants')
@Index(['productId', 'label'], { unique: true })
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) productId: string;
  @ManyToOne(() => Product, (p) => p.variants, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: Relation<Product>;
  @Column({ type: 'varchar', length: 100 }) label: string;
  @Column({ type: 'int' }) price: number;
  @Column({ type: 'int', nullable: true }) oldPrice: number | null;
  /** null = không giới hạn (dịch vụ). */
  @Column({ type: 'int', nullable: true }) stock: number | null;
  @Column({ type: 'int', default: 0 }) position: number;
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 20, unique: true }) code: string;
  @Index() @Column({ type: 'uuid' }) userId: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;
  @Index() @Column({ type: 'varchar', length: 20 }) status: OrderStatus;
  @Column({ type: 'varchar', length: 20 }) paymentMethod: PaymentMethod;
  @Column({ type: 'varchar', length: 500, nullable: true }) note: string | null;
  @Column({ type: 'int' }) subtotal: number;
  @Column({ type: 'int' }) shippingFee: number;
  @Column({ type: 'int' }) total: number;
  @Column({ type: 'int', default: 0 }) discount: number;
  @Column({ type: 'varchar', length: 50, nullable: true }) voucherCode: string | null;
  @Column({ type: 'varchar', length: 20, default: 'unpaid' }) paymentStatus: PaymentStatus;
  /** Mã giao dịch của cổng thanh toán / ngân hàng. */
  @Index() @Column({ type: 'varchar', length: 100, nullable: true }) paymentRef: string | null;
  @Column({ type: 'timestamptz', nullable: true }) paidAt: Date | null;
  @Column({ type: 'varchar', length: 100 }) recipientName: string;
  @Column({ type: 'varchar', length: 20 }) recipientPhone: string;
  @Column({ type: 'varchar', length: 300 }) recipientAddress: string;
  @Column({ type: 'double precision', nullable: true }) destLat: number | null;
  @Column({ type: 'double precision', nullable: true }) destLng: number | null;
  @Column({ type: 'double precision', nullable: true }) courierLat: number | null;
  @Column({ type: 'double precision', nullable: true }) courierLng: number | null;
  @Column({ type: 'varchar', length: 200, nullable: true }) courierLabel: string | null;
  @OneToMany(() => OrderItem, (i) => i.order, { cascade: true })
  items: Relation<OrderItem[]>;
  @OneToMany(() => OrderEvent, (e) => e.order, { cascade: true })
  events: Relation<OrderEvent[]>;
  @Index() @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt: Date;
}

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column({ type: 'uuid' }) orderId: string;
  @ManyToOne(() => Order, (o) => o.items, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: Relation<Order>;
  @Column({ type: 'uuid', nullable: true }) variantId: string | null;
  @Column({ type: 'varchar', length: 120 }) productSlug: string;
  @Column({ type: 'varchar', length: 200 }) productName: string;
  @Column({ type: 'varchar', length: 16 }) emoji: string;
  @Column({ type: 'varchar', length: 100 }) variantLabel: string;
  @Column({ type: 'int' }) quantity: number;
  @Column({ type: 'int' }) unitPrice: number;
  @Column({ type: 'int', default: 0 }) position: number;
}

@Entity('order_events')
export class OrderEvent {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column({ type: 'uuid' }) orderId: string;
  @ManyToOne(() => Order, (o) => o.events, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: Relation<Order>;
  @Column({ type: 'varchar', length: 20 }) status: OrderStatus;
  @Column({ type: 'varchar', length: 200 }) title: string;
  @Column({ type: 'varchar', length: 300, nullable: true }) note: string | null;
  @Column({ type: 'double precision', nullable: true }) lat: number | null;
  @Column({ type: 'double precision', nullable: true }) lng: number | null;
  @Column({ type: 'varchar', length: 200, nullable: true }) locationLabel: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('notifications')
@Index(['userId', 'createdAt'])
export class Notification {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) userId: string;
  @Column({ type: 'varchar', length: 200 }) title: string;
  @Column({ type: 'varchar', length: 500 }) body: string;
  @Column({ type: 'uuid', nullable: true }) orderId: string | null;
  @Column({ type: 'boolean', default: false }) read: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

/** Bộ đếm mã đơn theo ngày (tăng nguyên tử bằng INSERT ... ON CONFLICT). */
@Entity('order_counters')
export class OrderCounter {
  @Column({ type: 'varchar', length: 8, primary: true }) day: string;
  @Column({ type: 'int', default: 0 }) last: number;
}

@Entity('promotions')
export class Promotion {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 50, unique: true }) code: string;
  @Column({ type: 'varchar', length: 150 }) name: string;
  @Column({ type: 'varchar', length: 20 }) type: DiscountType;
  @Column({ type: 'int', default: 0 }) value: number;
  @Column({ type: 'int', nullable: true }) maxDiscount: number | null;
  @Column({ type: 'int', default: 0 }) minOrderValue: number;
  @Column({ type: 'int', nullable: true }) usageLimit: number | null;
  @Column({ type: 'int', default: 0 }) usedCount: number;
  @Column({ type: 'timestamptz' }) startsAt: Date;
  @Column({ type: 'timestamptz' }) endsAt: Date;
  @Column({ type: 'boolean', default: true }) active: boolean;
}

/** Mỗi khách một hội thoại tư vấn. */
@Entity('support_conversations')
export class SupportConversation {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', unique: true }) customerId: string;
  @Column({ type: 'int', default: 0 }) customerLastReadId: number;
  @Column({ type: 'int', default: 0 }) staffLastReadId: number;
  @Column({ type: 'timestamptz', default: () => 'now()' }) lastMessageAt: Date;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('support_messages')
@Index(['conversationId', 'id'])
export class SupportMessage {
  @PrimaryGeneratedColumn('increment') id: number;
  @Column({ type: 'uuid' }) conversationId: string;
  @Column({ type: 'uuid', nullable: true }) senderId: string | null;
  @Column({ type: 'boolean' }) fromStaff: boolean;
  @Column({ type: 'varchar', length: 1000, default: '' }) body: string;
  @Column({ type: 'text', nullable: true }) image: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

export const ENTITIES = [
  Promotion,
  SupportConversation,
  SupportMessage,
  User,
  Address,
  RefreshToken,
  OtpCode,
  Category,
  Product,
  ProductVariant,
  Order,
  OrderItem,
  OrderEvent,
  Notification,
  OrderCounter,
];
