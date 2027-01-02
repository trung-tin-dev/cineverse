import "dotenv/config";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP, jwt } from "better-auth/plugins";
import { Resend } from "resend";
import { prisma } from "./prisma.js";

const resend = new Resend(process.env.RESEND_API_KEY);

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    // Bật dòng dưới nếu bắt buộc xác thực email trước khi đăng nhập:
    // requireEmailVerification: true,
  },
  trustedOrigins: [
    "http://localhost:3000", // Next.js web
    "http://localhost:4000", // API Gateway
  ],
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: false, // Quan trọng: chặn user tự truyền role="admin" khi đăng ký!
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          sub: user.id,
          email: user.email,
          name: user.name,
          role: (user as { role?: string }).role ?? "customer",
        }),
      },
    }),
    emailOTP({
      otpLength: 6,
      expiresIn: 300, // 5 phút
      async sendVerificationOTP({ email, otp, type }) {
        const subjectMap: Record<string, string> = {
          "sign-in": "Mã OTP đăng nhập CineVerse",
          "email-verification": "Mã xác thực email CineVerse",
          "forget-password": "Mã OTP đặt lại mật khẩu CineVerse",
        };

        await resend.emails.send({
          from: process.env.RESEND_FROM || "CineVerse <onboarding@resend.dev>",
          to: email,
          subject: subjectMap[type] ?? "Mã OTP CineVerse",
          html: `
            <div style="font-family: sans-serif; line-height: 1.5;">
              <h2>Xin chào,</h2>
              <p>Mã xác thực OTP của bạn là:</p>
              <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; margin: 16px 0;">
                ${otp}
              </p>
              <p>Mã này có hiệu lực trong vòng <strong>5 phút</strong>. Không chia sẻ mã này cho bất kỳ ai.</p>
            </div>
          `,
        });
      },
    }),
  ],
});

export default auth;