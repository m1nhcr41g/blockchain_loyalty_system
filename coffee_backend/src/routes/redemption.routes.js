const express = require("express");
const router = express.Router();

const redemptionController = require("../controllers/redemption.controller");
const {verifyToken,authorizeRoles} = require("../middlewares/auth.middleware");

// CUSTOMER: tạo yêu cầu đổi quà
router.post("/",verifyToken,authorizeRoles("CUSTOMER"),redemptionController.createRedemption);

// ADMIN & STAFF: xem toàn bộ danh sách đơn đổi quà
router.get("/all",verifyToken,authorizeRoles("ADMIN","STAFF"),redemptionController.getAllRedemptions);

// STAFF & ADMIN: tra cứu phiếu đổi quà theo mã
router.get("/code/:redemptionCode",verifyToken,authorizeRoles("STAFF","ADMIN"),redemptionController.getRedemptionByCode);

// STAFF & ADMIN: xác nhận giao quà
router.patch("/:id/deliver",verifyToken,authorizeRoles("STAFF","ADMIN"),redemptionController.deliverRedemption);

// CUSTOMER: xem lịch sử đổi quà của chính mình
router.get("/",verifyToken,authorizeRoles("CUSTOMER"),redemptionController.getMyRedemptions);

module.exports = router;