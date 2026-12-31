"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"email" | "otp" | "password">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Bước 1: Gửi mã OTP về email
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "forget-password",
    });

    setLoading(false);
    if (error) {
      setMessage(`Lỗi: ${error.message}`);
      return;
    }

    setStep("otp");
    setMessage("Đã gửi mã OTP 6 số về email. Vui lòng kiểm tra hộp thư!");
  };

  // Bước 2: Kiểm tra mã OTP (đúng mới mở ô đổi mật khẩu)
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await authClient.emailOtp.checkVerificationOtp({
      email,
      otp,
      type: "forget-password",
    });

    setLoading(false);
    if (error) {
      setMessage(`Mã OTP không đúng hoặc đã hết hạn: ${error.message}`);
      return;
    }

    setStep("password");
    setMessage("Xác thực OTP thành công! Hãy nhập mật khẩu mới.");
  };

  // Bước 3: Đặt lại mật khẩu mới
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (newPassword !== confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    const { error } = await authClient.emailOtp.resetPassword({
      email,
      otp,
      password: newPassword,
    });

    setLoading(false);
    if (error) {
      setMessage(`Không thể đặt lại mật khẩu: ${error.message}`);
      return;
    }

    setMessage("Đặt lại mật khẩu thành công! Bạn có thể quay lại trang đăng nhập.");
    setNewPassword("");
    setConfirmPassword("");
    setOtp("");
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg space-y-4">
      <h1 className="text-2xl font-bold">Quên mật khẩu</h1>

      {step === "email" && (
        <form onSubmit={handleSendOtp} className="space-y-3">
          <p className="text-sm text-gray-600">
            Nhập email tài khoản để nhận mã OTP 6 số đặt lại mật khẩu.
          </p>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-2 border rounded"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Đang gửi..." : "Gửi mã OTP"}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-3">
          <p className="text-sm text-gray-600">
            Nhập mã OTP 6 số đã gửi tới <strong>{email}</strong>.
          </p>
          <input
            type="text"
            maxLength={6}
            placeholder="Mã OTP 6 số"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            required
            className="w-full p-2 border rounded tracking-widest text-center font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-amber-600 text-white rounded hover:bg-amber-700 disabled:opacity-50"
          >
            {loading ? "Đang kiểm tra..." : "Xác nhận OTP"}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setOtp("");
              setMessage("");
            }}
            className="w-full text-sm text-gray-600 underline"
          >
            Đổi email khác / Gửi lại mã
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handleResetPassword} className="space-y-3">
          <p className="text-sm text-green-700">
            Mã OTP hợp lệ. Nhập mật khẩu mới cho tài khoản <strong>{email}</strong>.
          </p>
          <input
            type="password"
            minLength={8}
            placeholder="Mật khẩu mới (tối thiểu 8 ký tự)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className="w-full p-2 border rounded"
          />
          <input
            type="password"
            minLength={8}
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full p-2 border rounded"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "Đang xử lý..." : "Đổi mật khẩu"}
          </button>
        </form>
      )}

      {message && <p className="text-sm text-amber-600">{message}</p>}

      <div className="pt-2 border-t text-center">
        <Link href="/auth" className="text-sm text-blue-600 underline">
          Quay lại Đăng nhập
        </Link>
      </div>
    </div>
  );
}