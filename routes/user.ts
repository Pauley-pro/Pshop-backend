import express from "express";
import { isAuthenticated, isAdmin } from "../middleware/auth";
import { 
    createUser, 
    activation, 
    loginUser, 
    getuser, 
    logout, updateUserInfo, 
    updateAvatar, updateUserAddresses, 
    deleteUserAddress, updateUserPassword, 
    userInfo, adminAllUsers, deleteUser, forgotPassword, resetPassword, resetPasswordWithCode, verifyResetCode } from "../controllers/user";

const router = express.Router();

router.post("/create-user", createUser);

router.post("/activation", activation);

router.post("/login-user", loginUser);

router.get("/getuser", isAuthenticated, getuser);

router.get("/logout", logout);

router.put("/update-user-info", isAuthenticated, updateUserInfo);

router.put("/update-avatar", isAuthenticated, updateAvatar);

router.put("/update-user-addresses", isAuthenticated, updateUserAddresses);

router.delete("/delete-user-address/:id", isAuthenticated, deleteUserAddress);

router.put("/update-user-password", isAuthenticated, updateUserPassword);

router.get("/user-info/:id", userInfo);

router.get("/admin-all-users", isAuthenticated, isAdmin("Admin"), adminAllUsers);

router.delete("/delete-user/:id", isAuthenticated, isAdmin("Admin"), deleteUser);

router.post("/forgot-password", forgotPassword);

router.post("/verify-reset-code", verifyResetCode);

router.put("/reset-password", resetPasswordWithCode);

router.put("/reset-password/:token", resetPassword);

export default router;
