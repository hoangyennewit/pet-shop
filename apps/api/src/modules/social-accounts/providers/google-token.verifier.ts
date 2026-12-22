import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { SOCIAL_MESSAGES } from "../social-accounts.constants.js";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from 'google-auth-library';
import { GoogleProfile } from "../interfaces/google-profile.interface.js";

@Injectable()
export class GoogleTokenVerifier {
    private readonly logger = new Logger(GoogleTokenVerifier.name);
    private readonly client = new OAuth2Client();
    private readonly clientIds: string[];
    constructor(config: ConfigService) {
        this.clientIds = (
            config.get<string>('GOOGLE_CLIENT_IDS') ??
            config.get<string>('GOOGLE_CLIENT_ID') ??
            ''
        )
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean);

        if (this.clientIds.length === 0) {
            this.logger.warn(
                'Chưa cấu hình GOOGLE_CLIENT_IDS: đăng nhập bằng Google bị tắt.',
            );
        }
    }
    async verify(idToken: string): Promise<GoogleProfile> {
        if (this.clientIds.length === 0) {
            throw new ServiceUnavailableException(SOCIAL_MESSAGES.GOOGLE_NOT_CONFIGURED);
        }

        let payload;
        try {
            const ticket = await this.client.verifyIdToken({
                idToken,
                audience: this.clientIds,
            });
            payload = ticket.getPayload();
        } catch (error) {
            this.logger.warn(`Xác minh ID token thất bại: ${(error as Error).message}`);
            throw new UnauthorizedException(SOCIAL_MESSAGES.GOOGLE_INVALID_TOKEN);
        }

        if (!payload?.sub || !payload.email) {
            throw new UnauthorizedException(SOCIAL_MESSAGES.GOOGLE_INVALID_TOKEN);
        }

        // Chỉ tin email do Google xác thực, nếu không có thể bị mạo danh email người khác.
        if (!payload.email_verified) {
            throw new UnauthorizedException(SOCIAL_MESSAGES.GOOGLE_EMAIL_UNVERIFIED);
        }

        return {
            sub: payload.sub,
            email: payload.email,
            fullName: payload.name?.trim() || payload.email.split('@')[0],
            avatarUrl: payload.picture,
            emailAuthoritative: payload.email.toLowerCase().endsWith('@gmail.com') || Boolean(payload.hd)
        };
    }
}