// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import express, { Request, Response, NextFunction } from "express";
import User from "../models/user";
import cloudinary from "cloudinary";
import ErrorHandler from "../utils/ErrorHandler";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import sendMail from "../utils/sendMail";
import sendToken from "../utils/jwtToken";
import { activationEmail, passwordResetCodeEmail } from "../utils/emailTemplates";

// create user
export const createUser = async (req: any, res: Response, next: NextFunction) => {
  console.log("Create user request received");
  try {
    const { name, email, password, avatar } = req.body;
    console.log("Request body:", req.body);
    const userEmail = await User.findOne({ email });

    if (userEmail) {
      console.log("User already exists");
      return next(new ErrorHandler("User already exists", 400));
    }

    const myCloud = await cloudinary.v2.uploader.upload(avatar, {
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
      await sendMail({
        email: user.email,
        subject: "Welcome to Pshop — activate your account",
        message: activationEmail(user.name, "customer", activationUrl),
      });
      res.status(201).json({
        success: true,
        message: `please check your email:- ${user.email} to activate your account!`,
      });
    } catch (error: any) {
      console.error("Error sending email:", error);
      return next(new ErrorHandler(error.message, 500));
    }
  } catch (error: any) {
    console.error("Error creating user:", error);
    return next(new ErrorHandler(error.message, 400));
  }
};

// create activation token
const createActivationToken = (user: any) => {
  return jwt.sign(user as object, process.env.ACTIVATION_SECRET as string, {
    expiresIn: "5m",
  });
};

// activate user
export const activation = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    console.log("Activation request received");
    try {
      const { activation_token } = req.body;
      console.log("Activation token:", activation_token);

      const newUser = jwt.verify(
        activation_token,
        process.env.ACTIVATION_SECRET as string
      ) as any as any;

      if (!newUser) {
        console.log("Invalid token");
        return next(new ErrorHandler("Invalid token", 400));
      }
      const { name, email, password, avatar } = newUser;

      let user = await User.findOne({ email });

      if (user) {
        console.log("User already exists");
        return next(new ErrorHandler("User already exists", 400));
      }
      user = await User.create({
        name,
        email,
        avatar,
        password,
      });

      sendToken(user, 201, res);
    } catch (error: any) {
      console.error("Error activating user:", error);
      return next(new ErrorHandler(error.message, 500));
    }
  });

// login user
export const loginUser = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return next(new ErrorHandler("Please provide the all fields!", 400));
      }

      const user = await User.findOne({ email }).select("+password");

      if (!user) {
        return next(new ErrorHandler("User doesn't exists!", 400));
      }

      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        return next(
          new ErrorHandler("Please provide the correct information", 400)
        );
      }

      sendToken(user, 201, res);
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// load user
export const getuser = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.user.id);

      if (!user) {
        return next(new ErrorHandler("User doesn't exists", 400));
      }

      res.status(200).json({
        success: true,
        user,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// log out user
export const logout = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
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
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update user info
export const updateUserInfo = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { email, password, phoneNumber, name } = req.body;

      const user = await User.findOne({ email }).select("+password");

      if (!user) {
        return next(new ErrorHandler("User not found", 400));
      }

      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        return next(
          new ErrorHandler("Please provide the correct information", 400)
        );
      }

      user.name = name;
      user.email = email;
      user.phoneNumber = phoneNumber;

      await user.save();

      res.status(201).json({
        success: true,
        user,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update user avatar
export const updateAvatar = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      let existsUser = await User.findById(req.user.id);

      if (!existsUser) {
        return next(new ErrorHandler("User not found", 404));
      }

      if (req.body.avatar !== "") {
        const imageId = existsUser.avatar.public_id;

        await cloudinary.v2.uploader.destroy(imageId);

        const myCloud = await cloudinary.v2.uploader.upload(req.body.avatar, {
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
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update user addresses
export const updateUserAddresses = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.user.id);

      if (!user) {
        return next(new ErrorHandler("User not found", 404));
      }

      const {
        addressId: requestedAddressId,
        _id: requestedId,
        ...addressData
      } = req.body;
      const addressId = requestedAddressId ?? requestedId;

      const existsAddress = addressId
        ? user.addresses.find(
            (address: any) => String(address._id) === String(addressId)
          )
        : null;

      // When editing, the address being updated is allowed to keep its type.
      const sameTypeAddress = user.addresses.find(
        (address: any) =>
          address.addressType === addressData.addressType &&
          (!existsAddress ||
            String(address._id) !== String(existsAddress._id))
      );
      if (sameTypeAddress) {
        return next(
          new ErrorHandler(`${addressData.addressType} address already exists`)
        );
      }

      if (existsAddress) {
        Object.assign(existsAddress, addressData);
      } else {
        // add the new address to the array
        user.addresses.push(addressData);
      }

      await user.save();

      res.status(200).json({
        success: true,
        user,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// delete user address
export const deleteUserAddress = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const userId = req.user._id;
      const addressId = req.params.id;

      await User.updateOne(
        {
          _id: userId,
        },
        { $pull: { addresses: { _id: addressId } } }
      );

      const user = await User.findById(userId);

      res.status(200).json({ success: true, user });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// update user password
export const updateUserPassword = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.user.id).select("+password");

      if (!user) {
        return next(new ErrorHandler("User not found", 404));
      }

      const isPasswordMatched = await user.comparePassword(
        req.body.oldPassword
      );

      if (!isPasswordMatched) {
        return next(new ErrorHandler("Old password is incorrect!", 400));
      }

      if (req.body.newPassword !== req.body.confirmPassword) {
        return next(
          new ErrorHandler("Password doesn't matched with each other!", 400)
        );
      }
      user.password = req.body.newPassword;

      await user.save();

      res.status(200).json({
        success: true,
        message: "Password updated successfully!",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// find user infoormation with the userId
export const userInfo = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.params.id);

      res.status(201).json({
        success: true,
        user,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// all users --- for admin
export const adminAllUsers = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const users = await User.find().sort({
        createdAt: -1,
      });
      res.status(201).json({
        success: true,
        users,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// delete users --- admin
export const deleteUser = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.params.id);

      if (!user) {
        return next(
          new ErrorHandler("User is not available with this id", 400)
        );
      }

      const imageId = user.avatar.public_id;

      await cloudinary.v2.uploader.destroy(imageId);

      await User.findByIdAndDelete(req.params.id);

      res.status(201).json({
        success: true,
        message: "User deleted successfully!",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });


const hashResetCode = (userId: string, code: string) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET_KEY as string)
    .update(`${userId}:${code}`)
    .digest("hex");

const validateResetCode = async (email: string, code: string) => {
  const user = await User.findOne({ email });
  if (!user || !user.resetPasswordCodeHash || !user.resetPasswordTime || user.resetPasswordTime <= new Date()) {
    return { user: null, message: "That code is invalid or has expired. Request a new code and try again.", statusCode: 400 };
  }

  const attempts = Number(user.resetPasswordAttempts ?? 0);
  if (attempts >= 5) {
    return { user: null, message: "Too many incorrect attempts. Request a new code.", statusCode: 429 };
  }

  const submittedHash = hashResetCode(String(user._id), code);
  const storedHash = String(user.resetPasswordCodeHash);
  const hashesMatch =
    /^[a-f0-9]{64}$/i.test(storedHash) &&
    crypto.timingSafeEqual(Buffer.from(submittedHash, "hex"), Buffer.from(storedHash, "hex"));

  if (!hashesMatch) {
    user.resetPasswordAttempts = attempts + 1;
    await user.save({ validateBeforeSave: false });
    return { user: null, message: "That code is incorrect. Check it and try again.", statusCode: 400 };
  }

  return { user, message: "Code verified.", statusCode: 200 };
};

// forgot password — email a short-lived verification code
export const forgotPassword = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const email = String(req.body.email ?? "").trim();

      if (!email) {
        return next(new ErrorHandler("Please enter your email!", 400));
      }

      const user = await User.findOne({ email });

      if (!user) {
        return next(new ErrorHandler("No account found with this email!", 404));
      }

      const resetCode = crypto.randomInt(0, 100_000).toString().padStart(5, "0");
      user.resetPasswordToken = undefined;
      user.resetPasswordCodeHash = hashResetCode(String(user._id), resetCode);
      user.resetPasswordAttempts = 0;
      user.resetPasswordTime = new Date(Date.now() + 10 * 60 * 1000);

      await user.save({ validateBeforeSave: false });

      try {
        await sendMail({
          email: user.email,
          subject: "Your Pshop password reset code",
          message: passwordResetCodeEmail(user.name, resetCode),
        });

        res.status(200).json({
          success: true,
          message: `A password reset code was sent to ${user.email}.`,
        });
      } catch (error: any) {
        user.resetPasswordToken = undefined;
        user.resetPasswordCodeHash = undefined;
        user.resetPasswordTime = undefined;
        user.resetPasswordAttempts = 0;
        await user.save({ validateBeforeSave: false });
        return next(new ErrorHandler((error as Error).message, 500));
      }
    } catch (error: any) {
      return next(new ErrorHandler((error as Error).message, 500));
    }
  });

// verify a code as it is entered in the reset form
export const verifyResetCode = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const email = String(req.body.email ?? "").trim();
    const code = String(req.body.code ?? "").trim();

    if (!email || !/^\d{5}$/.test(code)) {
      return next(new ErrorHandler("Enter your email and the five-digit code.", 400));
    }

    const result = await validateResetCode(email, code);
    if (!result.user) {
      return next(new ErrorHandler(result.message, result.statusCode));
    }

    res.status(200).json({ success: true, valid: true, message: result.message });
  } catch (error: any) {
    return next(new ErrorHandler((error as Error).message, 500));
  }
});

// verify a code and reset the password
export const resetPasswordWithCode = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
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

    const result = await validateResetCode(email, code);
    if (!result.user) {
      return next(new ErrorHandler(result.message, result.statusCode));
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
  } catch (error: any) {
    return next(new ErrorHandler((error as Error).message, 500));
  }
});

// reset password with emailed token
export const resetPassword = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const hashedToken = crypto
        .createHash("sha256")
        .update(req.params.token)
        .digest("hex");

      const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordTime: { $gt: new Date() },
      });

      if (!user) {
        return next(new ErrorHandler("Reset token is invalid or has expired!", 400));
      }

      const { password, confirmPassword } = req.body;

      if (!password || password !== confirmPassword) {
        return next(new ErrorHandler("Passwords do not match!", 400));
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
    } catch (error: any) {
      return next(new ErrorHandler((error as Error).message, 500));
    }
  });
