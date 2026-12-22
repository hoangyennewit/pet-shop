import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  ForeignKey,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import type {
  Carrier, DiscountType, OrderStatus, PaymentMethod, PaymentStatus, ProductSectionDto, ProductType, Role, ShippingZoneId, Species, TermKind,
} from '@pet-shop/shared';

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
@Index('UQ_addresses_default', ['userId'], { unique: true, where: '"isDefault"' })
export class Address {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index('IDX_addresses_user')
  @ForeignKey(() => User, { onDelete: 'CASCADE', name: 'addresses_userId_fkey' })
  @Column({ type: 'uuid' }) userId: string;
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
  @Index('IDX_refresh_tokens_user') @Column({ type: 'uuid' }) userId: string;
  @Column({ type: 'varchar', length: 64, unique: true }) tokenHash: string;
  /** Mọi token xoay vòng từ cùng một lần đăng nhập chia sẻ familyId. */
  @Index('IDX_refresh_tokens_family') @Column({ type: 'uuid' }) familyId: string;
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
  @ForeignKey(() => Category, { name: 'categories_parentId_fkey', onDelete: 'SET NULL' })
  @Column({ type: 'uuid', nullable: true }) parentId: string | null;
  @Column({ type: 'boolean', default: true }) active: boolean;
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 120, unique: true }) slug: string;
  @Column({ type: 'varchar', length: 200 }) name: string;
  @Column({ type: 'varchar', length: 100 }) brand: string;
  @Column({ type: 'varchar', length: 20 }) type: ProductType;
  @Index('IDX_products_species') @Column({ type: 'varchar', length: 10 }) species: Species;
  @Index('IDX_products_category') @Column({ type: 'uuid' }) categoryId: string;
  @Column({ type: 'varchar', length: 60, nullable: true }) ageStage: string | null;
  @Column({ type: 'varchar', length: 60, nullable: true }) usageNeed: string | null;
  @ManyToOne(() => Category, { nullable: false })
  @JoinColumn({ name: 'categoryId', foreignKeyConstraintName: 'products_categoryId_fkey' })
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
@Unique('product_variants_productId_label_key', ['productId', 'label'])
@Check('product_variants_price_check', '"price" >= 0')
@Check('product_variants_stock_check', '"stock" >= 0')
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) productId: string;
  @ManyToOne(() => Product, (p) => p.variants, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId', foreignKeyConstraintName: 'product_variants_productId_fkey' })
  product: Relation<Product>;
  @Column({ type: 'varchar', length: 100 }) label: string;
  @Column({ type: 'int' }) price: number;
  @Column({ type: 'int', nullable: true }) oldPrice: number | null;
  /** null = không giới hạn (dịch vụ). */
  @Column({ type: 'int', nullable: true }) stock: number | null;
  @Column({ type: 'int', default: 0 }) position: number;
}

@Entity('orders')
@Check('orders_discount_check', '"discount" >= 0')
export class Order {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 20, unique: true }) code: string;
  @Index('IDX_orders_user') @Column({ type: 'uuid' }) userId: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'userId', foreignKeyConstraintName: 'orders_userId_fkey' })
  user: Relation<User>;
  @Index('IDX_orders_status') @Column({ type: 'varchar', length: 20 }) status: OrderStatus;
  @Column({ type: 'varchar', length: 20 }) paymentMethod: PaymentMethod;
  @Column({ type: 'varchar', length: 500, nullable: true }) note: string | null;
  @Column({ type: 'int' }) subtotal: number;
  @Column({ type: 'int' }) shippingFee: number;
  @Column({ type: 'int' }) total: number;
  @Column({ type: 'int', default: 0 }) discount: number;
  @Column({ type: 'varchar', length: 50, nullable: true }) voucherCode: string | null;
  @Column({ type: 'varchar', length: 20, default: 'unpaid' }) paymentStatus: PaymentStatus;
  /** Mã giao dịch của cổng thanh toán / ngân hàng. */
  @Index('IDX_orders_payment_ref') @Column({ type: 'varchar', length: 100, nullable: true }) paymentRef: string | null;
  @Column({ type: 'timestamptz', nullable: true }) paidAt: Date | null;
  @Column({ type: 'varchar', length: 30, nullable: true }) shippingZone: ShippingZoneId | null;
  @Column({ type: 'varchar', length: 20, default: 'standard' }) carrier: Carrier;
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
  @Index('IDX_orders_created') @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt: Date;
}

@Entity('order_items')
@Check('order_items_quantity_check', '"quantity" > 0')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index('IDX_order_items_order') @Column({ type: 'uuid' }) orderId: string;
  @ManyToOne(() => Order, (o) => o.items, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId', foreignKeyConstraintName: 'order_items_orderId_fkey' })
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
  @Index('IDX_order_events_order') @Column({ type: 'uuid' }) orderId: string;
  @ManyToOne(() => Order, (o) => o.events, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId', foreignKeyConstraintName: 'order_events_orderId_fkey' })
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
@Index('IDX_notifications_user_created', ['userId', 'createdAt'])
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
@Check('promotions_type_check', `"type" IN ('percent', 'fixed', 'free_ship')`)
@Check('promotions_value_check', '"value" >= 0')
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
  @ForeignKey(() => User, { onDelete: 'CASCADE', name: 'support_conversations_customerId_fkey' })
  @Column({ type: 'uuid', unique: true }) customerId: string;
  @Column({ type: 'int', default: 0 }) customerLastReadId: number;
  @Column({ type: 'int', default: 0 }) staffLastReadId: number;
  @Column({ type: 'timestamptz', default: () => 'now()' }) lastMessageAt: Date;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('support_messages')
@Index('IDX_support_messages_conversation', ['conversationId', 'id'])
@Check('support_messages_check', `"body" <> '' OR "image" IS NOT NULL`)
export class SupportMessage {
  @PrimaryGeneratedColumn('increment') id: number;
  @ForeignKey(() => SupportConversation, { onDelete: 'CASCADE', name: 'support_messages_conversationId_fkey' })
  @Column({ type: 'uuid' }) conversationId: string;
  @ForeignKey(() => User, { onDelete: 'SET NULL', name: 'support_messages_senderId_fkey' })
  @Column({ type: 'uuid', nullable: true }) senderId: string | null;
  @Column({ type: 'boolean' }) fromStaff: boolean;
  @Column({ type: 'varchar', length: 1000, default: '' }) body: string;
  @Column({ type: 'text', nullable: true }) image: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('cart_items')
@Check('cart_items_quantity_check', '"quantity" BETWEEN 1 AND 99')
export class CartItem {
  @ForeignKey(() => User, { onDelete: 'CASCADE', name: 'cart_items_userId_fkey' })
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'cart_items_pkey' }) userId: string;
  @ForeignKey(() => ProductVariant, { onDelete: 'CASCADE', name: 'cart_items_variantId_fkey' })
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'cart_items_pkey' }) variantId: string;
  @Column({ type: 'int' }) quantity: number;
  @Column({ type: 'boolean', default: true }) selected: boolean;
  @Column({ type: 'int', default: 0 }) position: number;
}

@Entity('product_views')
@Index('IDX_product_views_user', ['userId', 'viewedAt'])
export class ProductView {
  @PrimaryGeneratedColumn('increment') id: number;
  @ForeignKey(() => User, { onDelete: 'CASCADE', name: 'product_views_userId_fkey' })
  @Column({ type: 'uuid' }) userId: string;
  @ForeignKey(() => Product, { onDelete: 'CASCADE', name: 'product_views_productId_fkey' })
  @Column({ type: 'uuid' }) productId: string;
  @Column({ type: 'timestamptz', default: () => 'now()' }) viewedAt: Date;
}

@Entity('search_queries')
@Index('IDX_search_queries_user', ['userId', 'createdAt'])
export class SearchQueryLog {
  @PrimaryGeneratedColumn('increment') id: number;
  @ForeignKey(() => User, { onDelete: 'CASCADE', name: 'search_queries_userId_fkey' })
  @Column({ type: 'uuid', nullable: true }) userId: string | null;
  @Column({ type: 'varchar', length: 100 }) query: string;
  @Column({ type: 'int' }) resultCount: number;
  @ForeignKey(() => Product, { onDelete: 'SET NULL', name: 'search_queries_topProductId_fkey' })
  @Column({ type: 'uuid', nullable: true }) topProductId: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

@Entity('search_synonyms')
export class SearchSynonym {
  /** Cụm khách hay gõ (chữ thường, không dấu) và từ tương ứng trong cửa hàng. */
  @PrimaryColumn({ type: 'varchar', length: 60, primaryKeyConstraintName: 'search_synonyms_pkey' }) term: string;
  @Column({ type: 'varchar', length: 60 }) synonym: string;
}

@Entity('catalog_terms')
@Unique('catalog_terms_kind_name_key', ['kind', 'name'])
export class CatalogTerm {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 20 }) kind: TermKind;
  @Column({ type: 'varchar', length: 60 }) name: string;
}

/** Nhật ký biến động tồn kho do đơn hàng. */
@Entity('inventory_logs')
@Index('IDX_inventory_logs_variant', ['variantId', 'createdAt'])
export class InventoryLog {
  @PrimaryGeneratedColumn('increment') id: number;
  @Column({ type: 'uuid' }) variantId: string;
  @Column({ type: 'uuid', nullable: true }) actorId: string | null;
  @Column({ type: 'uuid', nullable: true }) orderId: string | null;
  @Column({ type: 'int' }) change: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}

export const ENTITIES = [
  CartItem,
  ProductView,
  SearchQueryLog,
  SearchSynonym,
  CatalogTerm,
  InventoryLog,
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
