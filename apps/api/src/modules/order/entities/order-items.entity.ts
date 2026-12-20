import {
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import type { Relation } from "typeorm";
import { Order } from "./order.entity.js";
import { numericTransformer } from "../../../common/transformers/value-transformer.js";

@Entity('order_items')
export class OrderItem {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'order_id', type: 'uuid' })
    orderId!: string;

    @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE', nullable: false })
    @JoinColumn({ name: 'order_id' })
    order!: Relation<Order>;

    @Column({ name: 'variant_id', type: 'uuid' })
    variantId!: string;

    @Column({ name: 'product_name', type: 'varchar', length: 255, nullable: false })
    productName!: string;
    
    @Column({ name: 'variant_name', type: 'varchar', length: 255, nullable: false })
    variantName!: string;

    @Column({ name: 'sku', type: 'varchar', length: 100, nullable: false })
    sku!: string;

    @Column({ name: 'thumbnail_url', type: 'text', nullable: true })
    thumbnailUrl!: string | null;

    @Column({ name: 'unit_price', type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
    unitPrice!: number;

    @Column({ type: 'int' })
    quantity!: number;

    @Column({ name: 'total_price', type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
    totalPrice!: number;
}