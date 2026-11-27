import express, { Application } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import ErrorHandler from "./middleware/error";

dotenv.config();

const app: Application = express();

app.use(
  cors({
    origin: (process.env.CORS_ORIGIN ?? "https://pshop-frontend.vercel.app").split(","),
    credentials: true,
  })
);

// Product images are optimized in the browser before being sent as base64.
// Keep a firm cap on JSON bodies to avoid unbounded request memory use.
app.use(express.json({ limit: "8mb" }));
app.use(cookieParser());

app.use("/test", (_req, res) => {
  res.send("Hello world!");
});

app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// routes
import user from "./routes/user";
import shop from "./routes/shop";
import product from "./routes/product";
import event from "./routes/event";
import coupon from "./routes/coupounCode";
import payment from "./routes/payment";
import order from "./routes/order";
import conversation from "./routes/conversation";
import message from "./routes/message";
import withdraw from "./routes/withdraw";
import category from "./routes/category";
import navigation from "./routes/navigation";

app.use("/api/v2/user", user);
app.use("/api/v2/conversation", conversation);
app.use("/api/v2/message", message);
app.use("/api/v2/order", order);
app.use("/api/v2/shop", shop);
app.use("/api/v2/product", product);
app.use("/api/v2/event", event);
app.use("/api/v2/coupon", coupon);
app.use("/api/v2/payment", payment);
app.use("/api/v2/withdraw", withdraw);
app.use("/api/v2/category", category);
app.use("/api/v2/navigation", navigation);

// error handling (must be last)
app.use(ErrorHandler);

export default app;
