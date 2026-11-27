"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const headerNavigation_1 = require("../constants/headerNavigation");
const router = express_1.default.Router();
router.get("/header", (_req, res) => {
    res.status(200).json({
        success: true,
        items: headerNavigation_1.headerNavigation,
    });
});
exports.default = router;
