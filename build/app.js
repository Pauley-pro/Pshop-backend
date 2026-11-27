"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const error_1 = __importDefault(require("./middleware/error"));
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: (process.env.CORS_ORIGIN ?? "https://pshop-frontend.vercel.app").split(","),
    credentials: true,
}));
// Product images are optimized in the browser before being sent as base64.
// Keep a firm cap on JSON bodies to avoid unbounded request memory use.
app.use(express_1.default.json({ limit: "8mb" }));
app.use((0, cookie_parser_1.default)());
app.use("/test", (_req, res) => {
    res.send("Hello world!");
});
app.use(express_1.default.urlencoded({ extended: true, limit: "50mb" }));
// routes
const user_1 = __importDefault(require("./routes/user"));
const shop_1 = __importDefault(require("./routes/shop"));
const product_1 = __importDefault(require("./routes/product"));
const event_1 = __importDefault(require("./routes/event"));
const coupounCode_1 = __importDefault(require("./routes/coupounCode"));
const payment_1 = __importDefault(require("./routes/payment"));
const order_1 = __importDefault(require("./routes/order"));
const conversation_1 = __importDefault(require("./routes/conversation"));
const message_1 = __importDefault(require("./routes/message"));
const withdraw_1 = __importDefault(require("./routes/withdraw"));
const category_1 = __importDefault(require("./routes/category"));
const navigation_1 = __importDefault(require("./routes/navigation"));
app.use("/api/v2/user", user_1.default);
app.use("/api/v2/conversation", conversation_1.default);
app.use("/api/v2/message", message_1.default);
app.use("/api/v2/order", order_1.default);
app.use("/api/v2/shop", shop_1.default);
app.use("/api/v2/product", product_1.default);
app.use("/api/v2/event", event_1.default);
app.use("/api/v2/coupon", coupounCode_1.default);
app.use("/api/v2/payment", payment_1.default);
app.use("/api/v2/withdraw", withdraw_1.default);
app.use("/api/v2/category", category_1.default);
app.use("/api/v2/navigation", navigation_1.default);
// error handling (must be last)
app.use(error_1.default);
exports.default = app;
