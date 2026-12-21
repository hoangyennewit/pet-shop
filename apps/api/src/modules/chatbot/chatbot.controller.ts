import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ChatbotService, ChatResult } from './chatbot.service.js';
import { ChatRequestDto } from './dto/chat.dto.js';

@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  /**
   * POST /chatbot/message
   * Body: { message: string, history?: [{ role: 'user' | 'model', text: string }] }
   *
   * Giới hạn 10 request / phút / IP để tránh bị spam làm tốn quota Gemini.
   * (Cần cài @nestjs/throttler và đăng ký ThrottlerModule, xem ghi chú bên dưới.)
   */
  @Post('message')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async sendMessage(@Body() dto: ChatRequestDto): Promise<ChatResult> {
    return this.chatbotService.chat(dto.message.trim(), dto.history ?? []);
  }
}