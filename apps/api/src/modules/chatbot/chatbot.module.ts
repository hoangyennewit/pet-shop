import { Body, Controller, HttpCode, Logger, Module, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { chatSchema, type ChatInput } from '@pet-shop/shared';
import { Public } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { getEnv } from '../../config/env.js';

const SYSTEM_PROMPT =
  'Bạn là trợ lý của cửa hàng thú cưng PawJoy. Trả lời ngắn gọn bằng tiếng Việt về chăm sóc thú cưng và cách mua hàng. ' +
  'Không bịa giá hay tồn kho; hãy mời khách xem trang Cửa hàng hoặc nhắn nhân viên. Vấn đề sức khỏe nghiêm trọng thì khuyên đi bác sĩ thú y.';

/** Trợ lý AI (Gemini). Chưa cấu hình khóa thì trả lời hướng dẫn, không làm lỗi API. */
@Public()
@Controller('chatbot')
export class ChatbotController {
  private readonly logger = new Logger(ChatbotController.name);

  @Post('message')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async chat(@Body(zod(chatSchema)) input: ChatInput): Promise<{ reply: string }> {
    const { apiKey, model } = getEnv().gemini;
    if (!apiKey) return { reply: 'Trợ lý AI chưa được bật. Bạn chuyển sang tab "Nhân viên" để được tư vấn nhé.' };
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [...input.history, { role: 'user', text: input.message }].map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
      if (!reply) throw new Error('phản hồi rỗng');
      return { reply };
    } catch (err) {
      this.logger.error(`Gemini lỗi: ${err instanceof Error ? err.message : String(err)}`);
      return { reply: 'Trợ lý đang gặp sự cố, bạn thử lại sau ít phút hoặc nhắn nhân viên nhé.' };
    }
  }
}

@Module({ controllers: [ChatbotController] })
export class ChatbotModule {}
