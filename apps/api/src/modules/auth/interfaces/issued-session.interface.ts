/** Cặp token do BACKEND cấp (khác với token của Google). */
export interface IssuedSession {
  /** JWT sống ngắn (mặc định 15 phút), gửi kèm mỗi request. */
  accessToken: string;
  /** Chuỗi ngẫu nhiên sống lâu, chỉ dùng để xin access token mới. */
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}
