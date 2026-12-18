export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const layout = (title: string, inner: string): string => `<!doctype html>
<html lang="vi"><body style="margin:0;background:#fdf6ee;font-family:Arial,Helvetica,sans-serif;color:#3b2a1a">
<div style="max-width:480px;margin:24px auto;background:#ffffff;border-radius:16px;padding:28px;border:1px solid #f0e2d0">
<div style="font-size:22px;font-weight:bold;color:#e8772e">🐾 PawJoy</div>
<h1 style="font-size:18px;margin:16px 0 8px">${escapeHtml(title)}</h1>
${inner}
<p style="font-size:12px;color:#8a7a6a;margin-top:24px">Đây là email tự động từ PawJoy, vui lòng không trả lời.</p>
</div></body></html>`;

export function otpEmail(fullName: string, otp: string, minutes: number) {
  const subject = `${otp} là mã xác thực PawJoy của bạn`;
  const html = layout(
    'Xác thực email của bạn',
    `<p>Xin chào ${escapeHtml(fullName)},</p>
<p>Mã xác thực (OTP) của bạn là:</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:bold;background:#fff3e6;border-radius:12px;padding:12px 0;text-align:center">${escapeHtml(otp)}</p>
<p>Mã có hiệu lực trong ${minutes} phút. Tuyệt đối không chia sẻ mã này với bất kỳ ai.</p>
<p>Nếu bạn không đăng ký tài khoản PawJoy, hãy bỏ qua email này.</p>`,
  );
  const text = `Xin chào ${fullName},\nMã xác thực PawJoy của bạn là ${otp}. Mã có hiệu lực trong ${minutes} phút. Không chia sẻ mã này với bất kỳ ai.`;
  return { subject, html, text };
}

export function orderUpdateEmail(p: { fullName: string; code: string; title: string; body: string; link: string }) {
  const subject = `[PawJoy] ${p.title} - ${p.code}`;
  const html = layout(
    p.title,
    `<p>Xin chào ${escapeHtml(p.fullName)},</p>
<p>${escapeHtml(p.body)}</p>
<p>Mã đơn hàng: <b>${escapeHtml(p.code)}</b></p>
<p><a href="${escapeHtml(p.link)}" style="display:inline-block;background:#e8772e;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px">Theo dõi đơn hàng</a></p>`,
  );
  const text = `Xin chào ${p.fullName},\n${p.body}\nMã đơn hàng: ${p.code}\nTheo dõi: ${p.link}`;
  return { subject, html, text };
}

export function resetPasswordEmail(fullName: string, otp: string, minutes: number) {
  const subject = `${otp} là mã đặt lại mật khẩu PawJoy của bạn`;
  const html = layout(
    'Đặt lại mật khẩu',
    `<p>Xin chào ${escapeHtml(fullName)},</p>
<p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Mã xác nhận (OTP) là:</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:bold;background:#fff3e6;border-radius:12px;padding:12px 0;text-align:center">${escapeHtml(otp)}</p>
<p>Mã có hiệu lực trong ${minutes} phút. Tuyệt đối không chia sẻ mã này với bất kỳ ai.</p>
<p>Nếu bạn không yêu cầu, hãy bỏ qua email này — mật khẩu của bạn vẫn an toàn.</p>`,
  );
  const text = `Xin chào ${fullName},\nMã đặt lại mật khẩu PawJoy của bạn là ${otp}. Mã có hiệu lực trong ${minutes} phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.`;
  return { subject, html, text };
}

export function passwordChangedEmail(fullName: string) {
  const subject = '[PawJoy] Mật khẩu của bạn đã được thay đổi';
  const html = layout(
    'Mật khẩu đã được thay đổi',
    `<p>Xin chào ${escapeHtml(fullName)},</p>
<p>Mật khẩu tài khoản PawJoy của bạn vừa được đặt lại và mọi phiên đăng nhập cũ đã bị đăng xuất.</p>
<p>Nếu không phải bạn thực hiện, hãy đặt lại mật khẩu ngay hoặc liên hệ cửa hàng.</p>`,
  );
  const text = `Xin chào ${fullName},\nMật khẩu tài khoản PawJoy của bạn vừa được đặt lại. Nếu không phải bạn, hãy đặt lại mật khẩu ngay.`;
  return { subject, html, text };
}
