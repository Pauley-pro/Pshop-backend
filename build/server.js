"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const cloudinary_1 = __importDefault(require("cloudinary"));
const app_1 = __importDefault(require("./app"));
const Database_1 = __importDefault(require("./db/Database"));
// Handling uncaught Exception
process.on("uncaughtException", (err) => {
    console.log(`Error: ${err.message}`);
    console.log(`shutting down the server for handling uncaught exception`);
});
if (process.env.NODE_ENV !== "PRODUCTION") {
    dotenv_1.default.config();
}
(0, Database_1.default)();
cloudinary_1.default.v2.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});
const PORT = Number(process.env.PORT ?? 8000);
// create server
const server = app_1.default.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
// unhandled promise rejection
process.on("unhandledRejection", (err) => {
    console.log(`Shutting down the server for ${err.message}`);
    console.log(`shutting down the server for unhandle promise rejection`);
    server.close(() => {
        process.exit(1);
    });
});
