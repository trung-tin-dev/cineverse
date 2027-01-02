import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from 'express-rate-limit';
import { requireRole, verifyJwt } from "./middlewares/auth.js";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();
const port = Number(process.env.PORT) || 4000;
const authServiceUrl = process.env.AUTH_SERVICE_URL || "http://localhost:4001";
const webOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";

// 1. Bảo mật HTTP headers
app.use(helmet());

// 2. CORS chặt chẽ chỉ cho phép web frontend
app.use(
  cors({
    origin: webOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  })
);

// 3. Log request đi qua Gateway
app.use((req, _res, next) => {
  console.log(`[Gateway] ${req.method} ${req.originalUrl}`);
  next();
});

// 4. Rate limit chung cho toàn hệ thống (100 req / 1 phút / IP)
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later." },
});
app.use(globalLimiter);

// Rate limit riêng nghiêm ngặt hơn cho đăng nhập / đăng ký (20 req / 1 phút / IP)
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many auth attempts, please slow down." },
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "api-gateway" });
});

// Helper tạo proxy kèm xử lý lỗi gọn gàng
const createServiceProxy = (target: string, basePath: string, serviceName: string) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: (path) => `${basePath}${path}`,
    on: {
      error: (err, _req, res) => {
        console.error(`[Gateway Error] ${serviceName}:`, err.message);
        if ("status" in res && typeof res.status === "function") {
          res.status(502).json({
            error: `Service '${serviceName}' is temporarily unavailable`,
          });
        }
      },
    },
  });

// 5. Định tuyến sang auth-service (4001) - đặt TRƯỚC express.json()
// Route công khai (không cần JWT)
app.use("/api/auth", authLimiter, createServiceProxy(authServiceUrl, "/api/auth", "auth-service"));
app.use("/api/me", createServiceProxy(authServiceUrl, "/api/me", "auth-service"));



// (Sau này thêm cinema-service, booking-service... tương tự ở đây)
// Route cần đăng nhập (ví dụ: cinema-service, booking-service sau này)
// Gateway verify JWT -> gắn req.headers["x-user-id"] -> proxy tự động chuyển tiếp xuống service con
app.use(
  "/api/bookings",
  verifyJwt,
  createServiceProxy(process.env.BOOKING_SERVICE_URL || "http://localhost:4003", "/api/bookings", "booking-service")
);

app.use(express.json({ limit: "1mb" }));

app.listen(port, () => {
  console.log(`api-gateway running on http://localhost:${port}`);
});


// Test: Chỉ admin mới vào được
// app.get("/api/test/admin", verifyJwt, requireRole("admin"), (req, res) => {
//   res.json({
//     ok: true,
//     message: "Bạn có quyền admin!",
//     userId: req.headers["x-user-id"],
//     role: req.headers["x-user-role"],
//   });
// });

// // Test: Ai đã đăng nhập (có JWT hợp lệ) đều vào được
// app.get("/api/test/me", verifyJwt, (req, res) => {
//   res.json({
//     ok: true,
//     userId: req.headers["x-user-id"],
//     email: req.headers["x-user-email"],
//     role: req.headers["x-user-role"],
//   });
// });



// Sau này khi bạn dựng cinema-service hay route quản lý tài khoản, chỉ cần viết gọn như sau trong api-gateway/src/server.ts:
// app.use("/api/admin/users", verifyJwt, requireRole("admin"), createServiceProxy(...));
// app.use("/api/cinema-admin", verifyJwt, requireRole("cinema_admin", "admin"), createServiceProxy(...));
// app.use("/api/staff", verifyJwt, requireRole("cinema_staff", "cinema_admin", "admin"), createServiceProxy(...));