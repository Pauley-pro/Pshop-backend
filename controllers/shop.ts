// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import express, { Request, Response, NextFunction } from "express";
import path from "path";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import sendMail from "../utils/sendMail";
import { activationEmail, passwordResetCodeEmail } from "../utils/emailTemplates";
import Shop from "../models/shop";
import { isAuthenticated, isSeller, isAdmin } from "../middleware/auth";
import cloudinary from "cloudinary";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import ErrorHandler from "../utils/ErrorHandler";
import sendShopToken from "../utils/shopToken";

// create shop
export const createShop = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const sellerEmail = await Shop.findOne({ email });
    if (sellerEmail) {
      return next(new ErrorHandler("User already exists", 400));
    }

    const myCloud = await cloudinary.v2.uploader.upload(req.body.avatar, {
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
      await sendMail({
        email: seller.email,
        subject: "Welcome to Pshop — activate your seller account",
        message: activationEmail(seller.name, "seller", activationUrl),
      });
      res.status(201).json({
        success: true,
        message: `please check your email:- ${seller.email} to activate your shop!`,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  } catch (error: any) {
    return next(new ErrorHandler(error.message, 400));
  }
});

// create activation token
const createActivationToken = (seller: any) => {
  return jwt.sign(seller as object, process.env.ACTIVATION_SECRET as string, {
    expiresIn: "5m",
  });
};

// activate user
export const activation = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { activation_token } = req.body;

      const newSeller = jwt.verify(
        activation_token,
        process.env.ACTIVATION_SECRET as string
      ) as any as any;

      if (!newSeller) {
        return next(new ErrorHandler("Invalid token", 400));
      }
      const { name, email, password, avatar, zipCode, address, phoneNumber } =
        newSeller;

      let seller = await Shop.findOne({ email });

      if (seller) {
        return next(new ErrorHandler("User already exists", 400));
      }

      seller = await Shop.create({
        name,
        email,
        avatar,
        password,
        zipCode,
        address,
        phoneNumber,
      });

      sendShopToken(seller, 201, res);
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

const hashSellerResetCode = (sellerId: string, code: string) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET_KEY as string)
    .update(`${sellerId}:${code}`)
    .digest("hex");

const validateSellerResetCode = async (email: string, code: string) => {
  const seller = await Shop.findOne({ email });
  if (
    !seller ||
    !seller.resetPasswordCodeHash ||
    !seller.resetPasswordTime ||
    seller.resetPasswordTime <= new Date()
  ) {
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
  const matches =
    /^[a-f0-9]{64}$/i.test(storedHash) &&
    crypto.timingSafeEqual(
      Buffer.from(submittedHash, "hex"),
      Buffer.from(storedHash, "hex")
    );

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
export const forgotSellerPassword = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const email = String(req.body.email ?? "").trim();
    if (!email) return next(new ErrorHandler("Please enter your email!", 400));

    const seller = await Shop.findOne({ email });
    if (!seller) return next(new ErrorHandler("No seller account found with this email!", 404));

    const resetCode = crypto.randomInt(0, 100_000).toString().padStart(5, "0");
    seller.resetPasswordToken = undefined;
    seller.resetPasswordCodeHash = hashSellerResetCode(String(seller._id), resetCode);
    seller.resetPasswordAttempts = 0;
    seller.resetPasswordTime = new Date(Date.now() + 10 * 60 * 1000);
    await seller.save({ validateBeforeSave: false });

    try {
      await sendMail({
        email: seller.email,
        subject: "Your Pshop seller password reset code",
        message: passwordResetCodeEmail(seller.name, resetCode),
      });
      return res.status(200).json({
        success: true,
        message: `A reset code was sent to ${seller.email}.`,
      });
    } catch (error: any) {
      seller.resetPasswordCodeHash = undefined;
      seller.resetPasswordTime = undefined;
      seller.resetPasswordAttempts = 0;
      await seller.save({ validateBeforeSave: false });
      return next(new ErrorHandler(error.message, 500));
    }
  } catch (error: any) {
    return next(new ErrorHandler(error.message, 500));
  }
});

export const verifySellerResetCode = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const email = String(req.body.email ?? "").trim();
    const code = String(req.body.code ?? "").trim();
    if (!email || !/^\d{5}$/.test(code)) {
      return next(new ErrorHandler("Enter your email and the five-digit code.", 400));
    }

    const result = await validateSellerResetCode(email, code);
    if (!result.seller) return next(new ErrorHandler(result.message, result.statusCode));

    return res.status(200).json({ success: true, valid: true, message: result.message });
  } catch (error: any) {
    return next(new ErrorHandler(error.message, 500));
  }
});

export const resetSellerPasswordWithCode = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const email = String(req.body.email ?? "").trim();
    const code = String(req.body.code ?? "").trim();
    const { password, confirmPassword } = req.body;

    if (!email || !/^\d{5}$/.test(code)) {
      return next(new ErrorHandler("Enter your email and the five-digit code.", 400));
    }
    if (!password || password.length < 8 || password !== confirmPassword) {
      return next(new ErrorHandler("Use a password of at least 8 characters and make sure both password fields match.", 400));
    }

    const result = await validateSellerResetCode(email, code);
    if (!result.seller) return next(new ErrorHandler(result.message, result.statusCode));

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
  } catch (error: any) {
    return next(new ErrorHandler(error.message, 500));
  }
});

// login shop
export const loginShop = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return next(new ErrorHandler("Please provide the all fields!", 400));
      }

      const user = await Shop.findOne({ email }).select("+password");

      if (!user) {
        return next(new ErrorHandler("User doesn't exists!", 400));
      }

      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        return next(
          new ErrorHandler("Please provide the correct information", 400)
        );
      }

      sendShopToken(user, 201, res);
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// load shop
export const getseller = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const seller = await Shop.findById(req.seller._id);

      if (!seller) {
        return next(new ErrorHandler("User doesn't exists", 400));
      }

      res.status(200).json({
        success: true,
        seller,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// log out from shop
export const logout = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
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
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// get shop info
export const getShopInfo = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const shop = await Shop.findById(req.params.id);
      res.status(201).json({
        success: true,
        shop,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update shop profile picture
export const updateShopAvatar = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      let existsSeller = await Shop.findById(req.seller._id);

      if (!existsSeller) {
        return next(new ErrorHandler("Shop not found", 404));
      }

        const imageId = existsSeller.avatar.public_id;

        await cloudinary.v2.uploader.destroy(imageId);

        const myCloud = await cloudinary.v2.uploader.upload(req.body.avatar, {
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
        seller:existsSeller,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update seller info
export const updateSellerInfo = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { name, description, address, phoneNumber, zipCode } = req.body;

      const shop = await Shop.findOne(req.seller._id);

      if (!shop) {
        return next(new ErrorHandler("User not found", 400));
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
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// all sellers --- for admin
export const adminAllSellers = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const sellers = await Shop.find().sort({
        createdAt: -1,
      });
      res.status(201).json({
        success: true,
        sellers,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// delete seller ---admin
export const deleteSeller = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const seller = await Shop.findById(req.params.id);

      if (!seller) {
        return next(
          new ErrorHandler("Seller is not available with this id", 400)
        );
      }

      await Shop.findByIdAndDelete(req.params.id);

      res.status(201).json({
        success: true,
        message: "Seller deleted successfully!",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update seller withdraw methods --- sellers
export const updatePaymentMethods = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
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
        return next(new ErrorHandler("Complete all bank payout fields before saving.", 400));
      }

      const seller = await Shop.findByIdAndUpdate(req.seller._id, {
        withdrawMethod,
      }, { new: true, runValidators: true });

      if (!seller) return next(new ErrorHandler("Seller not found.", 404));

      res.status(201).json({
        success: true,
        seller,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// delete seller withdraw merthods --- only seller
export const deleteWithdrawMethod = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const seller = await Shop.findById(req.seller._id);

      if (!seller) {
        return next(new ErrorHandler("Seller not found with this id", 400));
      }

      seller.withdrawMethod = null;

      await seller.save();

      res.status(201).json({
        success: true,
        seller,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

