import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { SendMessageDto } from './dto/send-message.dto.js';
import { NewMessage, SupportRepository } from './support.repository.js';

@Injectable()
export class SupportService {
  constructor(private readonly repo: SupportRepository) {}

  // ---- Khách hàng: luôn suy ra hội thoại từ tài khoản đang đăng nhập ----

  async getOwnThread(customerId: string, after = 0) {
    const id = await this.repo.findByCustomer(customerId);
    if (!id) return { messages: [], unread: 0 };

    const [messages, unread] = await Promise.all([
      this.repo.listMessages(id, after),
      this.repo.countUnreadForCustomer(id),
    ]);
    return { messages, unread };
  }

  async sendAsCustomer(customerId: string, dto: SendMessageDto) {
    return this.repo.addCustomerMessage(customerId, this.toMessage(customerId, false, dto));
  }

  async markReadAsCustomer(customerId: string, messageId: number) {
    const id = await this.repo.findByCustomer(customerId);
    if (id) await this.repo.markRead(id, 'customer', messageId);
  }

  // ---- Nhân viên ----

  listConversations() {
    return this.repo.listConversations();
  }

  async getThread(conversationId: string, after = 0) {
    await this.assertExists(conversationId);
    return { messages: await this.repo.listMessages(conversationId, after) };
  }

  async sendAsStaff(staffId: string, conversationId: string, dto: SendMessageDto) {
    const message = this.toMessage(staffId, true, dto);
    await this.assertExists(conversationId);
    return this.repo.addStaffMessage(conversationId, message);
  }

  async markReadAsStaff(conversationId: string, messageId: number) {
    await this.repo.markRead(conversationId, 'staff', messageId);
  }

  private async assertExists(conversationId: string) {
    if (!(await this.repo.exists(conversationId))) {
      throw new NotFoundException('Không tìm thấy hội thoại');
    }
  }

  private toMessage(senderId: string, fromStaff: boolean, dto: SendMessageDto): NewMessage {
    const body = dto.body ?? '';
    const image = dto.image ?? null;
    if (!body && !image) {
      throw new BadRequestException('Tin nhắn không được để trống');
    }
    return { senderId, fromStaff, body, image };
  }
}
