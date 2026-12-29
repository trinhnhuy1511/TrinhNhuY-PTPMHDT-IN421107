import nodemailer from 'nodemailer';

export function createPasswordResetDeliveryStrategy(config, createTransport = nodemailer.createTransport) {
    const {
        smtpHost,
        smtpUser,
        smtpPass,
        smtpPort,
        smtpSecure,
        emailFrom,
        nodeEnv,
    } = config;

    if (!smtpHost || !smtpUser || !smtpPass) {
        if (nodeEnv === 'production') {
            return {
                mode: 'unavailable',
                async deliver() {
                    throw new Error('Password reset email delivery is not configured.');
                },
            };
        }

        return {
            mode: 'development',
            async deliver({ resetUrl }) {
                return { reset_url: resetUrl };
            },
        };
    }

    return {
        mode: 'smtp',
        createTransport() {
            return createTransport({
                host: smtpHost,
                port: Number(smtpPort || 587),
                secure: String(smtpSecure || 'false').toLowerCase() === 'true',
                auth: {
                    user: smtpUser,
                    pass: smtpPass,
                },
            });
        },
        async deliver({ transporter, email, resetUrl }) {
            await transporter.sendMail({
                from: emailFrom || smtpUser,
                to: email,
                subject: 'Đặt lại mật khẩu NavyStay',
                text: `Bạn đã yêu cầu đặt lại mật khẩu. Mở liên kết sau trong 1 giờ: ${resetUrl}`,
                html: `
                    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
                        <h2>Đặt lại mật khẩu NavyStay</h2>
                        <p>Bạn đã yêu cầu đặt lại mật khẩu. Liên kết này chỉ sử dụng một lần và hết hạn sau 1 giờ.</p>
                        <p><a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#1e3a5f;color:#fff;text-decoration:none;border-radius:6px">Đặt lại mật khẩu</a></p>
                    </div>
                `,
            });
        },
    };
}
