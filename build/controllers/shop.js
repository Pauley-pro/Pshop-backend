"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteWithdrawMethod = exports.updatePaymentMethods = exports.deleteSeller = exports.adminAllSellers = exports.updateSellerInfo = exports.updateShopAvatar = exports.getShopInfo = exports.logout = exports.getseller = exports.loginShop = exports.resetSellerPasswordWithCode = exports.verifySellerResetCode = exports.forgotSellerPassword = exports.activation = exports.createShop = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const sendMail_1 = __importDefault(require("../utils/sendMail"));
const emailTemplates_1 = require("../utils/emailTemplates");
const shop_1 = __importDefault(require("../models/shop"));
const cloudinary_1 = __importDefault(require("cloudinary"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const shopToken_1 = __importDefault(require("../utils/shopToken"));
// create shop
exports.createShop = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { email } = req.body;
        const sellerEmail = await shop_1.default.findOne({ email });
        if (sellerEmail) {
            return next(new ErrorHandler_1.default("User already exists", 400));
        }
        const myCloud = await cloudinary_1.default.v2.uploader.upload(req.body.avatar, {
            folder: "avatars",
        });
        const seller = {
            name: req.body.name,
            email: email,
            password: req.body.password,
            avatar: {
                public_id: myCloud.public_id,
                url: myCloud.secure_url,
            },
            address: req.body.address,
            phoneNumber: req.body.phoneNumber,
            zipCode: req.body.zipCode,
        };
        const activationToken = createActivationToken(seller);
        const activationUrl = `https://pshop-drab.vercel.app/seller/activation/${activationToken}`;
        try {
            await (0, sendMail_1.default)({
                email: seller.email,
                subject: "Welcome to Pshop — activate your seller account",
                message: (0, emailTemplates_1.activationEmail)(seller.name, "seller", activationUrl),
            });
            res.status(201).json({
                success: true,
                message: `please check your email:- ${seller.email} to activate your shop!`,
            });
        }
        catch (error) {
            return next(new ErrorHandler_1.default(error.message, 500));
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 400));
    }
});
// create activation token
const createActivationToken = (seller) => {
    return jsonwebtoken_1.default.sign(seller, process.env.ACTIVATION_SECRET, {
        expiresIn: "5m",
    });
};
// activate user
exports.activation = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { activation_token } = req.body;
        const newSeller = jsonwebtoken_1.default.verify(activation_token, process.env.ACTIVATION_SECRET);
        if (!newSeller) {
            return next(new ErrorHandler_1.default("Invalid token", 400));
        }
        const { name, email, password, avatar, zipCode, address, phoneNumber } = newSeller;
        let seller = await shop_1.default.findOne({ email });
        if (seller) {
            return next(new ErrorHandler_1.default("User already exists", 400));
        }
        seller = await shop_1.default.create({
            name,
            email,
            avatar,
            password,
            zipCode,
            address,
            phoneNumber,
        });
        (0, shopToken_1.default)(seller, 201, res);
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
const hashSellerResetCode = (sellerId, code) => crypto_1.default
    .createHmac("sha256", process.env.JWT_SECRET_KEY)
    .update(`${sellerId}:${code}`)
    .digest("hex");
const validateSellerResetCode = async (email, code) => {
    const seller = await shop_1.default.findOne({ email });
    if (!seller ||
        !seller.resetPasswordCodeHash ||
        !seller.resetPasswordTime ||
        seller.resetPasswordTime <= new Date()) {
        return {
            seller: null,
            message: "That code is invalid or has expired. Request a new code and try again.",
            statusCode: 400,
        };
    }
    const attempts = Number(seller.resetPasswordAttempts ?? 0);
    if (attempts >= 5) {
        return {
            seller: null,
            message: "Too many incorrect attempts. Request a new code.",
            statusCode: 429,
        };
    }
    const submittedHash = hashSellerResetCode(String(seller._id), code);
    const storedHash = String(seller.resetPasswordCodeHash);
    const matches = /^[a-f0-9]{64}$/i.test(storedHash) &&
        crypto_1.default.timingSafeEqual(Buffer.from(submittedHash, "hex"), Buffer.from(storedHash, "hex"));
    if (!matches) {
        seller.resetPasswordAttempts = attempts + 1;
        await seller.save({ validateBeforeSave: false });
        return {
            seller: null,
            message: "That code is incorrect. Check it and try again.",
            statusCode: 400,
        };
    }
    return { seller, message: "Code verified.", statusCode: 200 };
};
// Send a short-lived password recovery code to a seller.
exports.forgotSellerPassword = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const email = String(req.body.email ?? "").trim();
        if (!email)
            return next(new ErrorHandler_1.default("Please enter your email!", 400));
        const seller = await shop_1.default.findOne({ email });
        if (!seller)
            return next(new ErrorHandler_1.default("No seller account found with this email!", 404));
        const resetCode = crypto_1.default.randomInt(0, 100000).toString().padStart(5, "0");
        seller.resetPasswordToken = undefined;
        seller.resetPasswordCodeHash = hashSellerResetCode(String(seller._id), resetCode);
        seller.resetPasswordAttempts = 0;
        seller.resetPasswordTime = new Date(Date.now() + 10 * 60 * 1000);
        await seller.save({ validateBeforeSave: false });
        try {
            await (0, sendMail_1.default)({
                email: seller.email,
                subject: "Your Pshop seller password reset code",
                message: (0, emailTemplates_1.passwordResetCodeEmail)(seller.name, resetCode),
            });
            return res.status(200).json({
                success: true,
                message: `A reset code was sent to ${seller.email}.`,
            });
        }
        catch (error) {
            seller.resetPasswordCodeHash = undefined;
            seller.resetPasswordTime = undefined;
            seller.resetPasswordAttempts = 0;
            await seller.save({ validateBeforeSave: false });
            return next(new ErrorHandler_1.default(error.message, 500));
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
exports.verifySellerResetCode = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const email = String(req.body.email ?? "").trim();
        const code = String(req.body.code ?? "").trim();
        if (!email || !/^\d{5}$/.test(code)) {
            return next(new ErrorHandler_1.default("Enter your email and the five-digit code.", 400));
        }
        const result = await validateSellerResetCode(email, code);
        if (!result.seller)
            return next(new ErrorHandler_1.default(result.message, result.statusCode));
        return res.status(200).json({ success: true, valid: true, message: result.message });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
exports.resetSellerPasswordWithCode = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const email = String(req.body.email ?? "").trim();
        const code = String(req.body.code ?? "").trim();
        const { password, confirmPassword } = req.body;
        if (!email || !/^\d{5}$/.test(code)) {
            return next(new ErrorHandler_1.default("Enter your email and the five-digit code.", 400));
        }
        if (!password || password.length < 8 || password !== confirmPassword) {
            return next(new ErrorHandler_1.default("Use a password of at least 8 characters and make sure both password fields match.", 400));
        }
        const result = await validateSellerResetCode(email, code);
        if (!result.seller)
            return next(new ErrorHandler_1.default(result.message, result.statusCode));
        const seller = result.seller;
        seller.password = password;
        seller.resetPasswordToken = undefined;
        seller.resetPasswordCodeHash = undefined;
        seller.resetPasswordTime = undefined;
        seller.resetPasswordAttempts = 0;
        await seller.save();
        return res.status(200).json({
            success: true,
            message: "Password reset successful! Please sign in with your new password.",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// login shop
exports.loginShop = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return next(new ErrorHandler_1.default("Please provide the all fields!", 400));
        }
        const user = await shop_1.default.findOne({ email }).select("+password");
        if (!user) {
            return next(new ErrorHandler_1.default("User doesn't exists!", 400));
        }
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return next(new ErrorHandler_1.default("Please provide the correct information", 400));
        }
        (0, shopToken_1.default)(user, 201, res);
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// load shop
exports.getseller = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const seller = await shop_1.default.findById(req.seller._id);
        if (!seller) {
            return next(new ErrorHandler_1.default("User doesn't exists", 400));
        }
        res.status(200).json({
            success: true,
            seller,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// log out from shop
exports.logout = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        res.cookie("seller_token", null, {
            expires: new Date(Date.now()),
            httpOnly: true,
            sameSite: "none",
            secure: true,
        });
        res.status(201).json({
            success: true,
            message: "Log out successful!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// get shop info
exports.getShopInfo = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const shop = await shop_1.default.findById(req.params.id);
        res.status(201).json({
            success: true,
            shop,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update shop profile picture
exports.updateShopAvatar = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        let existsSeller = await shop_1.default.findById(req.seller._id);
        if (!existsSeller) {
            return next(new ErrorHandler_1.default("Shop not found", 404));
        }
        const imageId = existsSeller.avatar.public_id;
        await cloudinary_1.default.v2.uploader.destroy(imageId);
        const myCloud = await cloudinary_1.default.v2.uploader.upload(req.body.avatar, {
            folder: "avatars",
            width: 150,
        });
        existsSeller.avatar = {
            public_id: myCloud.public_id,
            url: myCloud.secure_url,
        };
        await existsSeller.save();
        res.status(200).json({
            success: true,
            seller: existsSeller,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update seller info
exports.updateSellerInfo = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { name, description, address, phoneNumber, zipCode } = req.body;
        const shop = await shop_1.default.findOne(req.seller._id);
        if (!shop) {
            return next(new ErrorHandler_1.default("User not found", 400));
        }
        shop.name = name;
        shop.description = description;
        shop.address = address;
        shop.phoneNumber = phoneNumber;
        shop.zipCode = zipCode;
        await shop.save();
        res.status(201).json({
            success: true,
            shop,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// all sellers --- for admin
exports.adminAllSellers = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const sellers = await shop_1.default.find().sort({
            createdAt: -1,
        });
        res.status(201).json({
            success: true,
            sellers,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// delete seller ---admin
exports.deleteSeller = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const seller = await shop_1.default.findById(req.params.id);
        if (!seller) {
            return next(new ErrorHandler_1.default("Seller is not available with this id", 400));
        }
        await shop_1.default.findByIdAndDelete(req.params.id);
        res.status(201).json({
            success: true,
            message: "Seller deleted successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update seller withdraw methods --- sellers
exports.updatePaymentMethods = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const input = req.body.withdrawMethod || {};
        const withdrawMethod = {
            bankName: String(input.bankName || "").trim(),
            bankCountry: String(input.bankCountry || "").trim(),
            bankSwiftCode: String(input.bankSwiftCode || "").trim().toUpperCase(),
            bankAccountNumber: String(input.bankAccountNumber || "").trim(),
            bankHolderName: String(input.bankHolderName || "").trim(),
            bankAddress: String(input.bankAddress || "").trim(),
        };
        if (Object.values(withdrawMethod).some((value) => !value)) {
            return next(new ErrorHandler_1.default("Complete all bank payout fields before saving.", 400));
        }
        const seller = await shop_1.default.findByIdAndUpdate(req.seller._id, {
            withdrawMethod,
        }, { new: true, runValidators: true });
        if (!seller)
            return next(new ErrorHandler_1.default("Seller not found.", 404));
        res.status(201).json({
            success: true,
            seller,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// delete seller withdraw merthods --- only seller
exports.deleteWithdrawMethod = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const seller = await shop_1.default.findById(req.seller._id);
        if (!seller) {
            return next(new ErrorHandler_1.default("Seller not found with this id", 400));
        }
        seller.withdrawMethod = null;
        await seller.save();
        res.status(201).json({
            success: true,
            seller,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
