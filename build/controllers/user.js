"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.resetPasswordWithCode = exports.verifyResetCode = exports.forgotPassword = exports.deleteUser = exports.adminAllUsers = exports.userInfo = exports.updateUserPassword = exports.deleteUserAddress = exports.updateUserAddresses = exports.updateAvatar = exports.updateUserInfo = exports.logout = exports.getuser = exports.loginUser = exports.activation = exports.createUser = void 0;
const user_1 = __importDefault(require("../models/user"));
const cloudinary_1 = __importDefault(require("cloudinary"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const sendMail_1 = __importDefault(require("../utils/sendMail"));
const jwtToken_1 = __importDefault(require("../utils/jwtToken"));
const emailTemplates_1 = require("../utils/emailTemplates");
// create user
const createUser = async (req, res, next) => {
    console.log("Create user request received");
    try {
        const { name, email, password, avatar } = req.body;
        console.log("Request body:", req.body);
        const userEmail = await user_1.default.findOne({ email });
        if (userEmail) {
            console.log("User already exists");
            return next(new ErrorHandler_1.default("User already exists", 400));
        }
        const myCloud = await cloudinary_1.default.v2.uploader.upload(avatar, {
            folder: "avatars",
        });
        const user = {
            name: name,
            email: email,
            password: password,
            avatar: {
                public_id: myCloud.public_id,
                url: myCloud.secure_url,
            },
        };
        const activationToken = createActivationToken(user);
        const activationUrl = `https://pshop-drab.vercel.app/activation/${activationToken}`;
        console.log("Activation URL:", activationUrl);
        try {
            await (0, sendMail_1.default)({
                email: user.email,
                subject: "Welcome to Pshop — activate your account",
                message: (0, emailTemplates_1.activationEmail)(user.name, "customer", activationUrl),
            });
            res.status(201).json({
                success: true,
                message: `please check your email:- ${user.email} to activate your account!`,
            });
        }
        catch (error) {
            console.error("Error sending email:", error);
            return next(new ErrorHandler_1.default(error.message, 500));
        }
    }
    catch (error) {
        console.error("Error creating user:", error);
        return next(new ErrorHandler_1.default(error.message, 400));
    }
};
exports.createUser = createUser;
// create activation token
const createActivationToken = (user) => {
    return jsonwebtoken_1.default.sign(user, process.env.ACTIVATION_SECRET, {
        expiresIn: "5m",
    });
};
// activate user
exports.activation = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    console.log("Activation request received");
    try {
        const { activation_token } = req.body;
        console.log("Activation token:", activation_token);
        const newUser = jsonwebtoken_1.default.verify(activation_token, process.env.ACTIVATION_SECRET);
        if (!newUser) {
            console.log("Invalid token");
            return next(new ErrorHandler_1.default("Invalid token", 400));
        }
        const { name, email, password, avatar } = newUser;
        let user = await user_1.default.findOne({ email });
        if (user) {
            console.log("User already exists");
            return next(new ErrorHandler_1.default("User already exists", 400));
        }
        user = await user_1.default.create({
            name,
            email,
            avatar,
            password,
        });
        (0, jwtToken_1.default)(user, 201, res);
    }
    catch (error) {
        console.error("Error activating user:", error);
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// login user
exports.loginUser = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return next(new ErrorHandler_1.default("Please provide the all fields!", 400));
        }
        const user = await user_1.default.findOne({ email }).select("+password");
        if (!user) {
            return next(new ErrorHandler_1.default("User doesn't exists!", 400));
        }
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return next(new ErrorHandler_1.default("Please provide the correct information", 400));
        }
        (0, jwtToken_1.default)(user, 201, res);
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// load user
exports.getuser = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const user = await user_1.default.findById(req.user.id);
        if (!user) {
            return next(new ErrorHandler_1.default("User doesn't exists", 400));
        }
        res.status(200).json({
            success: true,
            user,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// log out user
exports.logout = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        res.cookie("token", null, {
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
// update user info
exports.updateUserInfo = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { email, password, phoneNumber, name } = req.body;
        const user = await user_1.default.findOne({ email }).select("+password");
        if (!user) {
            return next(new ErrorHandler_1.default("User not found", 400));
        }
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return next(new ErrorHandler_1.default("Please provide the correct information", 400));
        }
        user.name = name;
        user.email = email;
        user.phoneNumber = phoneNumber;
        await user.save();
        res.status(201).json({
            success: true,
            user,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update user avatar
exports.updateAvatar = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        let existsUser = await user_1.default.findById(req.user.id);
        if (!existsUser) {
            return next(new ErrorHandler_1.default("User not found", 404));
        }
        if (req.body.avatar !== "") {
            const imageId = existsUser.avatar.public_id;
            await cloudinary_1.default.v2.uploader.destroy(imageId);
            const myCloud = await cloudinary_1.default.v2.uploader.upload(req.body.avatar, {
                folder: "avatars",
                width: 150,
            });
            existsUser.avatar = {
                public_id: myCloud.public_id,
                url: myCloud.secure_url,
            };
        }
        await existsUser.save();
        res.status(200).json({
            success: true,
            user: existsUser,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update user addresses
exports.updateUserAddresses = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const user = await user_1.default.findById(req.user.id);
        if (!user) {
            return next(new ErrorHandler_1.default("User not found", 404));
        }
        const { addressId: requestedAddressId, _id: requestedId, ...addressData } = req.body;
        const addressId = requestedAddressId ?? requestedId;
        const existsAddress = addressId
            ? user.addresses.find((address) => String(address._id) === String(addressId))
            : null;
        // When editing, the address being updated is allowed to keep its type.
        const sameTypeAddress = user.addresses.find((address) => address.addressType === addressData.addressType &&
            (!existsAddress ||
                String(address._id) !== String(existsAddress._id)));
        if (sameTypeAddress) {
            return next(new ErrorHandler_1.default(`${addressData.addressType} address already exists`));
        }
        if (existsAddress) {
            Object.assign(existsAddress, addressData);
        }
        else {
            // add the new address to the array
            user.addresses.push(addressData);
        }
        await user.save();
        res.status(200).json({
            success: true,
            user,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// delete user address
exports.deleteUserAddress = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const userId = req.user._id;
        const addressId = req.params.id;
        await user_1.default.updateOne({
            _id: userId,
        }, { $pull: { addresses: { _id: addressId } } });
        const user = await user_1.default.findById(userId);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update user password
exports.updateUserPassword = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const user = await user_1.default.findById(req.user.id).select("+password");
        if (!user) {
            return next(new ErrorHandler_1.default("User not found", 404));
        }
        const isPasswordMatched = await user.comparePassword(req.body.oldPassword);
        if (!isPasswordMatched) {
            return next(new ErrorHandler_1.default("Old password is incorrect!", 400));
        }
        if (req.body.newPassword !== req.body.confirmPassword) {
            return next(new ErrorHandler_1.default("Password doesn't matched with each other!", 400));
        }
        user.password = req.body.newPassword;
        await user.save();
        res.status(200).json({
            success: true,
            message: "Password updated successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// find user infoormation with the userId
exports.userInfo = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const user = await user_1.default.findById(req.params.id);
        res.status(201).json({
            success: true,
            user,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// all users --- for admin
exports.adminAllUsers = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const users = await user_1.default.find().sort({
            createdAt: -1,
        });
        res.status(201).json({
            success: true,
            users,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// delete users --- admin
exports.deleteUser = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const user = await user_1.default.findById(req.params.id);
        if (!user) {
            return next(new ErrorHandler_1.default("User is not available with this id", 400));
        }
        const imageId = user.avatar.public_id;
        await cloudinary_1.default.v2.uploader.destroy(imageId);
        await user_1.default.findByIdAndDelete(req.params.id);
        res.status(201).json({
            success: true,
            message: "User deleted successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
const hashResetCode = (userId, code) => crypto_1.default
    .createHmac("sha256", process.env.JWT_SECRET_KEY)
    .update(`${userId}:${code}`)
    .digest("hex");
const validateResetCode = async (email, code) => {
    const user = await user_1.default.findOne({ email });
    if (!user || !user.resetPasswordCodeHash || !user.resetPasswordTime || user.resetPasswordTime <= new Date()) {
        return { user: null, message: "That code is invalid or has expired. Request a new code and try again.", statusCode: 400 };
    }
    const attempts = Number(user.resetPasswordAttempts ?? 0);
    if (attempts >= 5) {
        return { user: null, message: "Too many incorrect attempts. Request a new code.", statusCode: 429 };
    }
    const submittedHash = hashResetCode(String(user._id), code);
    const storedHash = String(user.resetPasswordCodeHash);
    const hashesMatch = /^[a-f0-9]{64}$/i.test(storedHash) &&
        crypto_1.default.timingSafeEqual(Buffer.from(submittedHash, "hex"), Buffer.from(storedHash, "hex"));
    if (!hashesMatch) {
        user.resetPasswordAttempts = attempts + 1;
        await user.save({ validateBeforeSave: false });
        return { user: null, message: "That code is incorrect. Check it and try again.", statusCode: 400 };
    }
    return { user, message: "Code verified.", statusCode: 200 };
};
// forgot password — email a short-lived verification code
exports.forgotPassword = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const email = String(req.body.email ?? "").trim();
        if (!email) {
            return next(new ErrorHandler_1.default("Please enter your email!", 400));
        }
        const user = await user_1.default.findOne({ email });
        if (!user) {
            return next(new ErrorHandler_1.default("No account found with this email!", 404));
        }
        const resetCode = crypto_1.default.randomInt(0, 100000).toString().padStart(5, "0");
        user.resetPasswordToken = undefined;
        user.resetPasswordCodeHash = hashResetCode(String(user._id), resetCode);
        user.resetPasswordAttempts = 0;
        user.resetPasswordTime = new Date(Date.now() + 10 * 60 * 1000);
        await user.save({ validateBeforeSave: false });
        try {
            await (0, sendMail_1.default)({
                email: user.email,
                subject: "Your Pshop password reset code",
                message: (0, emailTemplates_1.passwordResetCodeEmail)(user.name, resetCode),
            });
            res.status(200).json({
                success: true,
                message: `A password reset code was sent to ${user.email}.`,
            });
        }
        catch (error) {
            user.resetPasswordToken = undefined;
            user.resetPasswordCodeHash = undefined;
            user.resetPasswordTime = undefined;
            user.resetPasswordAttempts = 0;
            await user.save({ validateBeforeSave: false });
            return next(new ErrorHandler_1.default(error.message, 500));
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// verify a code as it is entered in the reset form
exports.verifyResetCode = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const email = String(req.body.email ?? "").trim();
        const code = String(req.body.code ?? "").trim();
        if (!email || !/^\d{5}$/.test(code)) {
            return next(new ErrorHandler_1.default("Enter your email and the five-digit code.", 400));
        }
        const result = await validateResetCode(email, code);
        if (!result.user) {
            return next(new ErrorHandler_1.default(result.message, result.statusCode));
        }
        res.status(200).json({ success: true, valid: true, message: result.message });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// verify a code and reset the password
exports.resetPasswordWithCode = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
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
        const result = await validateResetCode(email, code);
        if (!result.user) {
            return next(new ErrorHandler_1.default(result.message, result.statusCode));
        }
        const user = result.user;
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordCodeHash = undefined;
        user.resetPasswordTime = undefined;
        user.resetPasswordAttempts = 0;
        await user.save();
        res.status(200).json({
            success: true,
            message: "Password reset successful! Please sign in with your new password.",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// reset password with emailed token
exports.resetPassword = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const hashedToken = crypto_1.default
            .createHash("sha256")
            .update(req.params.token)
            .digest("hex");
        const user = await user_1.default.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordTime: { $gt: new Date() },
        });
        if (!user) {
            return next(new ErrorHandler_1.default("Reset token is invalid or has expired!", 400));
        }
        const { password, confirmPassword } = req.body;
        if (!password || password !== confirmPassword) {
            return next(new ErrorHandler_1.default("Passwords do not match!", 400));
        }
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordCodeHash = undefined;
        user.resetPasswordTime = undefined;
        user.resetPasswordAttempts = 0;
        await user.save();
        res.status(200).json({
            success: true,
            message: "Password reset successful! Please login with your new password.",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
