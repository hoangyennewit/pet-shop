-- Chạy một lần trên database đã tạo từ trước (database mới đã có sẵn trong schema.sql).
CREATE TABLE IF NOT EXISTS support_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, -- mỗi khách một hội thoại
    customer_last_read_id BIGINT NOT NULL DEFAULT 0,
    staff_last_read_id BIGINT NOT NULL DEFAULT 0, -- hộp thư chung của cả nhóm nhân viên
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
    from_staff BOOLEAN NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    image_data TEXT, -- ảnh đã nén ở trình duyệt, dạng data URL
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (body <> '' OR image_data IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_support_messages_conversation ON support_messages(conversation_id, id);
