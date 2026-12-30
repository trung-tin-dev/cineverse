"use client";

import { useState } from "react";
import { signIn, signUp, signOut, useSession } from "@/lib/auth-client";

export default function AuthPage() {
  const { data: session, isPending } = useSession();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (isRegister) {
      await signUp.email(
        { name, email, password },
        {
          onSuccess: () => setMessage("Đăng ký thành công!"),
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

  if (isPending) return <div className="p-8">Đang tải...</div>;

  if (session) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg space-y-4">
        <h1 className="text-xl font-bold">Đã đăng nhập</h1>
        <p>Tên: {session.user.name}</p>
        <p>Email: {session.user.email}</p>
        <button
          onClick={() => signOut()}
          className="w-full py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Đăng xuất
        </button>
      </div>
    );
  }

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
    </div>
  );
}