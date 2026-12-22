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
import type { OrderStatus, PaymentMethod, ProductSectionDto, ProductType, Role, Species } from '@pet-shop/shared';
import { ProductSearchDocumentEntity } from '../modules/search/entities/product-search-document.entity.js';
import { OrderStatusHistory } from '../modules/order/entities/order_status_histories.js';
import { UserSession } from '../modules/auth/entities/user-session.entity.js';
import { VerificationToken } from '../modules/auth/entities/verification-token.entity.js';
import { Payment } from '../modules/payment/entities/payment.entity.js';
import { SocialAccount } from '../modules/social-accounts/entities/social-account.entity.js';

// Lưu ý ESM: các thuộc tính quan hệ dùng Relation<> để metadata decorator không tham chiếu lớp khai báo sau.

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 254, unique: true }) email: string;
  @Column({ type: 'varchar', length: 150 }) fullName: string;
  @Column({ type: 'varchar', length: 20, nullable: true, unique: true }) phone: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true, }) passwordHash: string | null;
  @Column({ type: 'text', nullable: true }) avatarUrl: string | null;
  @Column({ type: 'varchar', length: 20, default: 'customer' }) role: Role;
  @Column({ type: 'boolean', default: false }) emailVerified: boolean;
  @Column({ type: 'timestamptz', nullable: true }) emailVerifiedAt: Date | null;
  @Column({ type: 'boolean', default: true }) active: boolean;
  @Column({ type: 'int', default: 0 }) failedLogins: number;
  @Column({ type: 'timestamptz', nullable: true }) lockedUntil: Date | null;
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
  @Column({ type: 'varchar', length: 100, default: '' }) province: string;
  @Column({ type: 'varchar', length: 100, default: '' }) district: string;
  @Column({ type: 'varchar', length: 100, default: '' }) ward: string;
  @Column({ type: 'text', default: '' }) street: string;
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
  @Column({ type: 'varchar', length: 180, unique: true }) slug: string;
  @Column({ type: 'varchar', length: 150 }) name: string;
  @Column({ type: 'varchar', length: 16, default: '🐾' }) emoji: string;
  @Column({ type: 'varchar', length: 300, default: '' }) description: string;
  @Column({ type: 'int', default: 0 }) position: number;
  @Column({ name: 'parent_id', type: 'uuid', nullable: true }) parentId: string | null;
  @Column({ name: 'icon_url', type: 'text', nullable: true }) iconUrl: string | null;
  @Column({ name: 'is_active', type: 'boolean', default: true }) active: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 280, unique: true }) slug: string;
  @Column({ type: 'varchar', length: 255 }) name: string;
  @Column({ type: 'varchar', length: 150, default: '' }) brand: string;
  @Column({ type: 'varchar', length: 20 }) type: ProductType;
  @Index() @Column({ type: 'varchar', length: 10 }) species: Species;
  @Index() @Column({ type: 'uuid' }) categoryId: string;
  @ManyToOne(() => Category, { nullable: false })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<Category>;
  @Column({ type: 'varchar', length: 16, default: '🐾' }) emoji: string;
  @Column({ type: 'jsonb', default: () => "'[]'" }) images: string[];
  @Column({ type: 'jsonb', default: () => "'[]'" }) sections: ProductSectionDto[];
  @Column({ type: 'boolean', default: true }) active: boolean;
  @OneToMany(() => ProductVariant, (v) => v.product, { cascade: true })
  variants: Relation<ProductVariant[]>;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @Column({ name: 'brand_id', type: 'uuid', nullable: true }) brandId: string | null;
  @Column({ type: 'text', nullable: true }) summary: string | null;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'jsonb', default: () => "'{}'" }) specifications: Record<string, unknown>;
  @Column({ name: 'avg_rating', type: 'numeric', precision: 2, scale: 1, default: 0, transformer: { to: (v: number) => v, from: (v: string) => Number(v) } }) avgRating: number;
  @Column({ name: 'review_count', type: 'int', default: 0 }) reviewCount: number;
  @Column({ type: 'int', default: 0 }) soldCount: number;
  // active is kept for existing catalog/admin code; SQL trigger synchronizes this field.
  @Column({ type: 'enum', enum: ['DRAFT', 'ACTIVE', 'HIDDEN'], enumName: 'product_status', default: 'ACTIVE' }) status: 'DRAFT' | 'ACTIVE' | 'HIDDEN';
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}

@Entity('product_variants')
@Index(['productId', 'label'], { unique: true })
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) productId: string;
  @ManyToOne(() => Product, (p) => p.variants, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: Relation<Product>;
  @Column({ type: 'varchar', length: 150 }) label: string;
  @Column({ type: 'int' }) price: number;
  @Column({ type: 'int', nullable: true }) oldPrice: number | null;
  /** null = không giới hạn (dịch vụ). */
  @Column({ type: 'int', nullable: true }) stock: number | null;
  @Column({ type: 'int', default: 0 }) position: number;
  @Column({ type: 'boolean', default: true }) active: boolean;
  @Column({ type: 'varchar', length: 100, unique: true, default: () => "('PJ-' || gen_random_uuid()::text)" }) sku: string;
  @Column({ type: 'jsonb', default: () => "'{}'" }) attributes: Record<string, unknown>;
  @Column({ name: 'weight_gram', type: 'int', default: 0 }) weightGram: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  code: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Index()
  @Column({ type: 'varchar', length: 20 })
  status: OrderStatus;

  @Column({ type: 'varchar', length: 20 })
  paymentMethod: PaymentMethod;

  // Khuyến mãi - bổ sung từ HEAD
  @Column({ type: 'uuid', nullable: true })
  promotionId: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  // Lý do hủy đơn - bổ sung từ HEAD
  @Column({ type: 'varchar', length: 500, nullable: true })
  cancelReason: string | null;

  @Column({ type: 'int' })
  subtotal: number;

  @Column({ type: 'int', default: 0 })
  shippingFee: number;

  // Số tiền giảm giá - bổ sung từ HEAD
  @Column({ type: 'int', default: 0 })
  discountAmount: number;

  @Column({ type: 'int' })
  total: number;

  // Thông tin người nhận
  @Column({ type: 'varchar', length: 150 })
  recipientName: string;

  @Column({ type: 'varchar', length: 20 })
  recipientPhone: string;

  @Column({ type: 'varchar', length: 300 })
  recipientAddress: string;

  // Tọa độ giao hàng
  @Column({ type: 'double precision', nullable: true })
  destLat: number | null;

  @Column({ type: 'double precision', nullable: true })
  destLng: number | null;

  // Theo dõi vị trí người giao hàng
  @Column({ type: 'double precision', nullable: true })
  courierLat: number | null;

  @Column({ type: 'double precision', nullable: true })
  courierLng: number | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  courierLabel: string | null;

  @OneToMany(() => OrderItem, (i) => i.order, {
    cascade: true,
  })
  items: Relation<OrderItem[]>;

  @OneToMany(() => OrderEvent, (e) => e.order, {
    cascade: true,
  })
  events: Relation<OrderEvent[]>;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
  @OneToMany(() => Payment, (p) => p.order)
  payments: Relation<Payment[]>;
}

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column({ type: 'uuid' }) orderId: string;

  @ManyToOne(() => Order, (o) => o.items, { 
    nullable: false, 
    onDelete: 'CASCADE' 
  })
  @JoinColumn({ name: 'orderId' })
  order: Relation<Order>;

  @Column({ type: 'uuid', nullable: true }) variantId: string | null;
  @Column({ type: 'varchar', length: 280 }) productSlug: string;
  @Column({ type: 'varchar', length: 255 }) productName: string;
  @Column({ type: 'varchar', length: 16, default: '🐾' }) emoji: string;
  @Column({ type: 'varchar', length: 150 }) variantLabel: string;

  // Bổ sung: mã SKU tại thời điểm đặt hàng
  @Column({ type: 'varchar', length: 100, nullable: true })
  sku: string | null;

  // Bổ sung: ảnh sản phẩm tại thời điểm đặt hàng
  @Column({ type: 'text', nullable: true })
  thumbnailUrl: string | null;

  @Column({ type: 'int' }) quantity: number;
  @Column({ type: 'int' }) unitPrice: number;

  // Bổ sung: số lượng hàng đang được giữ trong kho
  @Column({ type: 'int', default: 0 })
  reservedQuantity: number;

  @Column({ type: 'int', default: 0 }) position: number;
}

@Entity('order_events')
export class OrderEvent {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Index()
  @Column({ type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, (o) => o.events, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'orderId' })
  order: Relation<Order>;
  @Column({ type: 'varchar', length: 20 }) status: OrderStatus;
  // Bổ sung: trạng thái trước khi thay đổi
  @Column({ type: 'varchar', length: 20, nullable: true }) fromStatus: OrderStatus | null;
  // Bổ sung: người thực hiện thay đổi
  @Column({ type: 'uuid', nullable: true }) changedBy: string | null;
  // Bổ sung: phân biệt chuyển trạng thái và cập nhật vị trí
  @Column({ type: 'boolean', default: true }) isStatusTransition: boolean;
  @Column({ type: 'varchar', length: 200 }) title: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) note: string | null;
  @Column({ type: 'double precision', nullable: true }) lat: number | null;
  @Column({ type: 'double precision', nullable: true }) lng: number | null;
  @Column({ type: 'varchar', length: 200, nullable: true })locationLabel: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('notifications')
@Index(['userId', 'createdAt'])
export class Notification {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) userId: string;
  @Column({ type: 'varchar', length: 255 }) title: string;
  @Column({ type: 'text' }) body: string;
  @Column({ type: 'uuid', nullable: true }) orderId: string | null;
  @Column({ type: 'boolean', default: false }) read: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @Column({ type: 'enum', enum: ['ORDER_UPDATE', 'PROMOTION', 'PET_CARE_REMINDER'], enumName: 'notification_type', default: 'ORDER_UPDATE' }) type: 'ORDER_UPDATE' | 'PROMOTION' | 'PET_CARE_REMINDER';
  @Column({ name: 'reference_url', type: 'text', nullable: true }) referenceUrl: string | null;
}

/** Bộ đếm mã đơn theo ngày (tăng nguyên tử bằng INSERT ... ON CONFLICT). */
@Entity('order_counters')
export class OrderCounter {
  @Column({ type: 'varchar', length: 8, primary: true }) day: string;
  @Column({ type: 'int', default: 0 }) last: number;
}

export const ENTITIES = [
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
  SocialAccount,
  UserSession,
  VerificationToken,
  Payment,
  ProductSearchDocumentEntity,
  OrderStatusHistory,
];