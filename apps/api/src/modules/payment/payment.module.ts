import { Module } from "@nestjs/common";
import { PaymentService } from "./payment.service.js";
import { PaymentRepository } from "./payment.repository.js";
import { CodProvider } from "./providers/cod.provider.js";
import { OrderModule } from "../order/order.module.js";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Payment } from "./entities/payment.entity.js";

@Module({
    imports: [TypeOrmModule.forFeature([Payment]),OrderModule],
    providers: [PaymentService, PaymentRepository, CodProvider],
    exports: [PaymentService]
})

export class PaymentModule {}