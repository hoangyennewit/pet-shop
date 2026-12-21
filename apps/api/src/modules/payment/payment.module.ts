import { Module } from "@nestjs/common";
import { PaymentService } from "./payment.service.js";
import { PaymentRepository } from "./payment.repository.js";
import { CodProvider } from "./providers/cod.provider.js";
import { OrderModule } from "../order/order.module.js";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Payment } from "./entities/payment.entity.js";
import { ZaloPayClient } from "./zalopay/zalopay.client.js";
import { ZaloPayService } from "./zalopay/zalopay.service.js";
import { WebhookSecretGuard } from "./webhook-secret-guard.js";
import { BankQrProvider } from "./providers/bank-qr.provider.js";
import { ZaloPayController } from "./zalopay/zalopay.controller.js";
import { PaymentController } from "./payment.controller.js";

@Module({
    imports: [TypeOrmModule.forFeature([Payment]),OrderModule],
    controllers: [PaymentController, ZaloPayController],
    providers: [PaymentService, PaymentRepository, CodProvider, BankQrProvider, WebhookSecretGuard,
    ZaloPayService, ZaloPayClient,],
    exports: [PaymentService]
})

export class PaymentModule {}