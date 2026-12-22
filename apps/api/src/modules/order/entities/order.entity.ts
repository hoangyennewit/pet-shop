import {
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import type { Relation } from "typeorm";
import { OrderStatus } from "./order-status.enum.js";
import { OrderItem } from "./order-items.entity.js";
import { OrderStatusHistory } from "./order_status_histories.js";
import { Payment } from "../../payment/entities/payment.entity.js";
import { numericTransformer } from "../../../common/transformers/value-transformer.js";

export interface ShippingAddress {
    recipientName: string;
    phone: string;
    address: string;
}

@Entity('orders')
export class Order {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'order_code', type: 'varchar', length: 30, unique: true })
    orderCode!: string;

    @Column({ name: 'user_id', type: 'uuid' })
    userId!: string;

    @Column({ name: 'promotion_id', type: 'uuid', nullable: true })
    promotionId!: string | null;

    @Column({ name: 'shipping_address', type: 'jsonb' })
    shippingAddress!: ShippingAddress;

    @Column({ name: 'subtotal', type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
    subtotal!: number;

    @Column({ name: 'shipping_fee', type: 'numeric', precision: 12, scale: 2, default: 0, transformer: numericTransformer })
    shippingFee!: number;

    @Column({ name: 'discount_amount', type: 'numeric', precision: 12, scale: 2, default: 0, transformer: numericTransformer })
    discountAmount!: number;

    @Column({ name: 'total_amount', type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
    totalAmount!: number;

    @Column({ type: 'enum', enum: OrderStatus, enumName: 'order_status', default: OrderStatus.PENDING })
    status!: OrderStatus;

    @Column({ type: 'text', nullable: true })
    note!: string | null;

    @Column({ name: 'cancel_reason', type: 'text', nullable: true })
    cancelReason!: string | null;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt!: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt!: Date;

    @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'] })
    items!: Relation<OrderItem[]>;

    @OneToMany(() => Payment, (payment) => payment.order)
    payments!: Relation<Payment[]>;

    @OneToMany(() => OrderStatusHistory, (history) => history.order)
    statusHistories!: Relation<OrderStatusHistory[]>;
}