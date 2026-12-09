const express = require("express");
const router = express.Router();
const pointRuleController = require("../controllers/point-rule.controller");
const { verifyToken, authorizeRoles } = require("../middlewares/auth.middleware");

// Xác thực token cho tất cả route Point Rule
router.use(verifyToken);

// GET /api/v1/point-rules — ADMIN và STAFF đều có thể đọc quy tắc tích điểm
router.get("/", authorizeRoles("ADMIN", "STAFF"), pointRuleController.getAllPointRules);

// POST /api/v1/point-rules — Chỉ ADMIN được tạo mới
router.post("/", authorizeRoles("ADMIN"), pointRuleController.createPointRule);

// PUT /api/v1/point-rules/:id — Chỉ ADMIN được cập nhật
router.put("/:id", authorizeRoles("ADMIN"), pointRuleController.updatePointRule);

module.exports = router;