"use client";

import { useState } from "react";
import { authClient, signIn, signUp, signOut, useSession } from "@/lib/auth-client";

export default function AuthPage() {
  const { data: session, isPending } = useSession();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showOtpBox, setShowOtpBox] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (isRegister) {
      await signUp.email(
        { name, email, password },
        {
          onSuccess: async () => {
            setMessage("Đăng ký thành công! Đang gửi mã OTP xác thực email...");
            const { error } = await authClient.emailOtp.sendVerificationOtp({
              email,
              type: "email-verification",
            });
            if (error) {
              setMessage(`Đăng ký xong nhưng lỗi gửi OTP: ${error.message}`);
            } else {
              setShowOtpBox(true);
              setMessage("Đã gửi mã OTP 6 số về email. Hãy kiểm tra hộp thư!");
            }
          },
          onError: (ctx) => setMessage(ctx.error.message),
        }
      );
    } else {
      await signIn.email(
        { email, password },
        {
          onSuccess: () => setMessage("Đăng nhập thành công!"),
          onError: (ctx) => setMessage(ctx.error.message),
        }
      );
    }
  };

  // Gửi lại / gửi OTP xác thực email
  const handleSendOtp = async (targetEmail: string) => {
    setMessage("");
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email: targetEmail,
      type: "email-verification",
    });
    if (error) {
      setMessage(`Lỗi gửi OTP: ${error.message}`);
    } else {
      setShowOtpBox(true);
      setMessage("Đã gửi mã OTP 6 số về email!");
    }
  };

  // Kiểm tra mã OTP
  const handleVerifyOtp = async (targetEmail: string) => {
    setMessage("");
    const { error } = await authClient.emailOtp.verifyEmail({
      email: targetEmail,
      otp,
    });
    if (error) {
      setMessage(`Mã OTP không hợp lệ: ${error.message}`);
    } else {
      setMessage("Xác thực email thành công!");
      setShowOtpBox(false);
      setOtp("");
    }
  };

  const handleGetToken = async () => {
    const { data, error } = await authClient.token();
    if (error) {
      setMessage(`Lỗi lấy token: ${error.message}`);
      return;
    }
    console.log("JWT Token:", data?.token);
    setMessage("Đã in JWT Token ra Console (F12)!");
  };

  if (isPending) return <div className="p-8">Đang tải...</div>;

  // Giao diện khi ĐÃ đăng nhập
  if (session) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg space-y-4">
        <h1 className="text-xl font-bold">Đã đăng nhập</h1>
        <p>Tên: {session.user.name}</p>
        <p>Email: {session.user.email}</p>
        <p>
          Trạng thái email:{" "}
          <span className={session.user.emailVerified ? "text-green-600 font-semibold" : "text-amber-600 font-semibold"}>
            {session.user.emailVerified ? "Đã xác thực" : "Chưa xác thực"}
          </span>
        </p>

        {/* Nếu chưa xác thực email thì hiện nút gửi OTP & ô nhập */}
        {!session.user.emailVerified && (
          <div className="p-3 bg-slate-50 border rounded space-y-3">
            <button
              onClick={() => handleSendOtp(session.user.email)}
              className="w-full py-2 bg-amber-600 text-white rounded hover:bg-amber-700"
            >
              Gửi mã OTP xác thực email
            </button>

            {showOtpBox && (
              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Nhập mã OTP 6 số"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full p-2 border rounded tracking-widest text-center font-mono"
                />
                <button
                  onClick={() => handleVerifyOtp(session.user.email)}
                  className="w-full py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                >
                  Xác nhận OTP
                </button>
              </div>
            )}
          </div>
        )}

        {message && <p className="text-sm text-blue-600">{message}</p>}

        <button
          onClick={handleGetToken}
          className="w-full py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Test lấy JWT Token
        </button>

        <button
          onClick={() => signOut()}
          className="w-full py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Đăng xuất
        </button>
      </div>
    );
  }

  // Giao diện khi CHƯA đăng nhập
  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg space-y-4">
      <h1 className="text-2xl font-bold">
        {isRegister ? "Đăng ký CineVerse" : "Đăng nhập CineVerse"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-3">
        {isRegister && (
          <input
            type="text"
            placeholder="Họ và tên"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full p-2 border rounded"
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full p-2 border rounded"
        />
        <input
          type="password"
          placeholder="Mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full p-2 border rounded"
        />
        <button
          type="submit"
          className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {isRegister ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </form>

      {message && <p className="text-sm text-amber-600">{message}</p>}

      <button
        onClick={() => {
          setIsRegister(!isRegister);
          setMessage("");
        }}
        className="text-sm text-blue-600 underline"
      >
        {isRegister ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký"}
      </button>
      {!isRegister && (


        <div className="text-right">
          <a href="/forgot-password" className="text-sm text-blue-600 underline">
            Quên mật khẩu?
          </a>
        </div>
      )}

      
    </div>
  );
}