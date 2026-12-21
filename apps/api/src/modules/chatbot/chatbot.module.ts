// chatbot.module.ts
import { Module } from '@nestjs/common';
import { ChatbotController } from './chatbot.controller.js';
import { ChatbotService } from './chatbot.service.js';
// import { ProductsModule } from '../products/products.module.js'; // để inject ProductsService vào ChatbotService

@Module({
//   imports: [ProductsModule], // để inject ProductsService vào ChatbotService
  controllers: [ChatbotController],
  providers: [ChatbotService],
})
export class ChatbotModule {}