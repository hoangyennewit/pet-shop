import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI, Type } from '@google/genai';
// import { ProductsService } from '../products/products.service';

/* ===================== Types ===================== */

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface ChatProduct {
  id: string | number;
  name: string;
  price: number; // VND
  brand?: string;
  category?: string; // vd: pate, hạt, cát vệ sinh, đồ chơi...
  petType?: string; // vd: mèo, chó, chim, cá...
  description?: string;
  stock: number;
}

export type ChatMode = 'GENERAL' | 'PRODUCT_IN_STOCK' | 'PRODUCT_NOT_IN_STOCK';

export interface ChatResult {
  reply: string;
  mode: ChatMode;
  products: Pick<ChatProduct, 'id' | 'name' | 'price'>[]; // để frontend render card
}

interface IntentAnalysis {
  intent: 'GENERAL' | 'PRODUCT_ADVICE';
  wantsToBuy: boolean;
  petType: string | null;
  category: string | null;
  keywords: string[];
  maxPrice: number | null;
}

/* ===================== Service ===================== */

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);
  private readonly ai: GoogleGenAI | null;
  private readonly model: string;
  private readonly shopName: string;

  constructor(
    private readonly config: ConfigService,
    // private readonly productsService: ProductsService,
  ) {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    this.ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
    this.model = this.config.get('GEMINI_MODEL') ?? 'gemini-2.5-flash';
    this.shopName = this.config.get('SHOP_NAME') ?? 'Pet Shop';
  }

  /* ---------- Entry point ---------- */
  async chat(message: string, history: ChatHistoryItem[] = []): Promise<ChatResult> {
    if (!this.ai) {
      return {
        reply: 'Tính năng tư vấn AI hiện chưa được kích hoạt. Bạn vui lòng liên hệ trực tiếp cửa hàng để được hỗ trợ nhé.',
        mode: 'GENERAL',
        products: [],
      };
    }

    const recentHistory = history.slice(-10); // giới hạn ngữ cảnh để tiết kiệm token

    try {
      // Bước 1: phân loại ý định khách hàng
      const analysis = await this.analyzeIntent(message, recentHistory);

      // Hình thái 1: câu hỏi chung -> Gemini tự trả lời
      if (analysis.intent === 'GENERAL') {
        const reply = await this.generate(this.generalPrompt(), message, recentHistory);
        return { reply, mode: 'GENERAL', products: [] };
      }

      /*
      // Hình thái 2: tư vấn sản phẩm -> tra database
      const products = await this.findProducts(analysis);

      if (products.length > 0) {
        const reply = await this.generate(
          this.inStockPrompt(products, analysis.wantsToBuy),
          message,
          recentHistory,
        );
        return {
          reply,
          mode: 'PRODUCT_IN_STOCK',
          products: products.map(({ id, name, price }) => ({ id, name, price })),
        };
      }

      // Không có sản phẩm trong shop
      const reply = await this.generate(
        this.notInStockPrompt(analysis.wantsToBuy),
        message,
        recentHistory,
      );
      return { reply, mode: 'PRODUCT_NOT_IN_STOCK', products: [] };
      */

      // Tạm thời dùng câu trả lời chung khi chưa bật tra cứu sản phẩm trong database.
      const reply = await this.generate(this.generalPrompt(), message, recentHistory);
      return { reply, mode: 'GENERAL', products: [] };
    } catch (err) {
      this.logger.error('Chatbot error', err as Error);
      return {
        reply:
          'Xin lỗi bạn, hệ thống tư vấn đang gặp sự cố nhỏ. Bạn vui lòng thử lại sau ít phút hoặc liên hệ trực tiếp shop để được hỗ trợ nhé 🐾',
        mode: 'GENERAL',
        products: [],
      };
    }
  }

  /* ---------- Bước 1: phân tích ý định (trả JSON có schema) ---------- */
  private async analyzeIntent(
    message: string,
    history: ChatHistoryItem[],
  ): Promise<IntentAnalysis> {
    const response = await this.ai!.models.generateContent({
      model: this.model,
      contents: [...this.toContents(history), { role: 'user', parts: [{ text: message }] }],
      config: {
        temperature: 0,
        systemInstruction: `Bạn là bộ phân loại tin nhắn cho chatbot của cửa hàng thú cưng.
Phân tích tin nhắn mới nhất (có xét ngữ cảnh hội thoại) và trả về JSON:
- intent: "PRODUCT_ADVICE" nếu khách muốn được tư vấn/hỏi/mua/hỏi giá một loại sản phẩm cho thú cưng (thức ăn, pate, hạt, cát vệ sinh, đồ chơi, phụ kiện, thuốc, sữa tắm...). Ngược lại là "GENERAL" (kiến thức chăm sóc, bệnh, hành vi, chào hỏi, câu hỏi khác).
- wantsToBuy: true nếu khách thể hiện ý định mua/đặt hàng/lấy sản phẩm.
- petType: loài thú cưng (mèo, chó, ...) hoặc null.
- category: loại sản phẩm chuẩn hoá ngắn gọn (vd "pate", "hạt khô", "cát vệ sinh") hoặc null.
- keywords: các từ khoá tìm kiếm sản phẩm (tiếng Việt, không dấu và có dấu đều được), tối đa 5.
- maxPrice: ngân sách tối đa bằng VND nếu khách nêu, ngược lại null.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: { type: Type.STRING, enum: ['GENERAL', 'PRODUCT_ADVICE'] },
            wantsToBuy: { type: Type.BOOLEAN },
            petType: { type: Type.STRING, nullable: true },
            category: { type: Type.STRING, nullable: true },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            maxPrice: { type: Type.NUMBER, nullable: true },
          },
          required: ['intent', 'wantsToBuy', 'keywords'],
        },
      },
    });

    try {
      const parsed = JSON.parse(response.text ?? '{}');
      return {
        intent: parsed.intent === 'PRODUCT_ADVICE' ? 'PRODUCT_ADVICE' : 'GENERAL',
        wantsToBuy: !!parsed.wantsToBuy,
        petType: parsed.petType ?? null,
        category: parsed.category ?? null,
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
        maxPrice: typeof parsed.maxPrice === 'number' ? parsed.maxPrice : null,
      };
    } catch {
      // Parse lỗi -> coi như câu hỏi chung
      return {
        intent: 'GENERAL',
        wantsToBuy: false,
        petType: null,
        category: null,
        keywords: [],
        maxPrice: null,
      };
    }
  }

  /*
  // ---------- Tra database ----------
  private async findProducts(a: IntentAnalysis): Promise<ChatProduct[]> {
    // Lần 1: lọc đầy đủ
    let products = await this.productsService.searchForChatbot({
      keywords: a.keywords,
      petType: a.petType ?? undefined,
      category: a.category ?? undefined,
      maxPrice: a.maxPrice ?? undefined,
      limit: 5,
    });

    // Lần 2: nới lỏng (bỏ ngân sách + category) nếu chưa có kết quả
    if (products.length === 0 && (a.maxPrice || a.category)) {
      products = await this.productsService.searchForChatbot({
        keywords: a.keywords,
        petType: a.petType ?? undefined,
        limit: 5,
      });
    }

    return products.filter((p) => p.stock > 0);
  }
  */

  /* ---------- Gọi Gemini sinh câu trả lời ---------- */
  private async generate(
    systemInstruction: string,
    message: string,
    history: ChatHistoryItem[],
  ): Promise<string> {
    const response = await this.ai!.models.generateContent({
      model: this.model,
      contents: [...this.toContents(history), { role: 'user', parts: [{ text: message }] }],
      config: { systemInstruction, temperature: 0.5, maxOutputTokens: 1024 },
    });
    return (response.text ?? '').trim() || 'Xin lỗi bạn, mình chưa có câu trả lời phù hợp ạ.';
  }

  private toContents(history: ChatHistoryItem[]) {
    return history.map((h) => ({ role: h.role, parts: [{ text: h.text }] }));
  }

  /* ===================== Prompts ===================== */

  private basePersona(): string {
    return `Bạn là nhân viên tư vấn của cửa hàng thú cưng "${this.shopName}".
Phong cách: thân thiện, lịch sự, ngắn gọn, xưng "mình" và gọi khách là "bạn" (hoặc "anh/chị" nếu khách xưng như vậy). Có thể dùng emoji nhẹ nhàng. Trả lời bằng tiếng Việt.`;
  }

  /** Hình thái 1: kiến thức chung của Gemini */
  private generalPrompt(): string {
    return `${this.basePersona()}

Nhiệm vụ: trả lời câu hỏi của khách bằng kiến thức của bạn về thú cưng và các chủ đề liên quan.
Quy tắc:
- Không bịa tên sản phẩm hay giá của cửa hàng. Nếu khách hỏi về sản phẩm/giá của shop, hãy mời khách nói rõ nhu cầu để mình kiểm tra.
- Với vấn đề sức khoẻ nghiêm trọng (bỏ ăn, nôn, co giật, chảy máu...), khuyên khách đưa thú cưng đến bác sĩ thú y.
- Nếu câu hỏi hoàn toàn không liên quan đến thú cưng, vẫn trả lời ngắn gọn lịch sự rồi nhẹ nhàng hướng về lĩnh vực thú cưng.`;
  }

  /** Hình thái 2a: có sản phẩm trong shop */
  private inStockPrompt(products: ChatProduct[], wantsToBuy: boolean): string {
    const list = products
      .map(
        (p, i) =>
          `${i + 1}. ${p.name}${p.brand ? ` (${p.brand})` : ''} - ${this.formatPrice(p.price)}` +
          `${p.description ? ` - ${p.description}` : ''}`,
      )
      .join('\n');

    return `${this.basePersona()}

DANH SÁCH SẢN PHẨM ĐANG CÓ TẠI SHOP (nguồn dữ liệu duy nhất):
${list}

Quy tắc bắt buộc:
- Chỉ giới thiệu sản phẩm nằm trong danh sách trên, ghi đúng tên và đúng giá. TUYỆT ĐỐI không bịa thêm sản phẩm, thương hiệu hay giá.
- Chọn ra sản phẩm phù hợp nhất với nhu cầu của khách (tối đa 3), nêu tên + giá, giải thích ngắn gọn vì sao phù hợp.
- Nếu trong danh sách thực sự KHÔNG có sản phẩm phù hợp với nhu cầu, hãy nói shop hiện tạm thời chưa có loại đó, đừng cố gợi ý sản phẩm không liên quan.
${
  wantsToBuy
    ? '- Khách có ý định mua: xác nhận sản phẩm còn hàng và mời khách cho biết số lượng, để lại thông tin hoặc đặt hàng qua website/hotline để shop chốt đơn.'
    : '- Cuối câu có thể hỏi thêm nhu cầu (độ tuổi, cân nặng, ngân sách...) để tư vấn chính xác hơn.'
}`;
  }

  /** Hình thái 2b: shop không có sản phẩm */
  private notInStockPrompt(wantsToBuy: boolean): string {
    return `${this.basePersona()}

TÌNH HUỐNG: Khách đang hỏi về một loại sản phẩm mà cửa hàng HIỆN KHÔNG CÓ trong hệ thống.

Quy tắc bắt buộc:
- KHÔNG được nói hay ngụ ý rằng shop đang bán sản phẩm cụ thể nào. KHÔNG bịa tên sản phẩm của shop.
- Tư vấn khách nên chọn LOẠI sản phẩm / thành phần / tiêu chí nào phù hợp (có thể nêu một vài thương hiệu phổ biến trên thị trường để tham khảo).
- Nếu nêu giá, phải ghi rõ đây là "giá tham khảo ngoài thị trường" (khoảng giá, ước chừng, có thể thay đổi), không phải giá của shop.
${
  wantsToBuy
    ? '- Khách muốn mua: thông báo lịch sự rằng sản phẩm này TẠM THỜI CHƯA CÓ tại shop, xin lỗi vì sự bất tiện, và mời khách xem các sản phẩm tương tự hoặc để lại thông tin để shop báo khi có hàng.'
    : '- Cuối câu có thể thông báo nhẹ rằng hiện shop tạm thời chưa có loại này.'
}`;
  }

  /* ===================== Helpers ===================== */

  private formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  }
}