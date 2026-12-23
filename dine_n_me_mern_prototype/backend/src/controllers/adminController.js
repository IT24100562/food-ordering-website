import * as adminService from "../services/adminService.js";
import { clearAdminCookie, setAdminCookie } from "../middleware/adminAuth.js";

export async function login(req, res) {
  const result = await adminService.login(req.body?.email, req.body?.password);
  setAdminCookie(res, result.token);
  res.json({ admin: result.admin });
}

export function logout(_req, res) {
  clearAdminCookie(res);
  res.json({ ok: true });
}

export function getCurrentAdmin(req, res) {
  res.json({ admin: { id: req.admin.sub, role: req.admin.role } });
}

export async function listFoods(_req, res) { res.json(await adminService.getFoodList()); }
export async function createFood(req, res) { res.status(201).json(await adminService.createFood(req.body)); }
export async function updateFood(req, res) { res.json(await adminService.updateFood(req.params.id, req.body)); }
export async function deleteFood(req, res) { await adminService.deleteFood(req.params.id); res.json({ ok: true }); }
export async function uploadFoodImage(req, res) {
  res.json(await adminService.uploadFoodImage(req.params.id, req.file.buffer, req.file.mimetype));
}

export async function listCategories(_req, res) { res.json(await adminService.getCategoryList()); }
export async function createCategory(req, res) { res.status(201).json(await adminService.createCategory(req.body)); }
export async function updateCategory(req, res) { res.json(await adminService.updateCategory(req.params.id, req.body)); }
export async function deleteCategory(req, res) { await adminService.deleteCategory(req.params.id); res.json({ ok: true }); }

export async function listCoupons(_req, res) { res.json(await adminService.getCouponList()); }
export async function createCoupon(req, res) { res.status(201).json(await adminService.createCoupon(req.body)); }
export async function updateCoupon(req, res) { res.json(await adminService.updateCoupon(req.params.id, req.body)); }
export async function deleteCoupon(req, res) { await adminService.deleteCoupon(req.params.id); res.json({ ok: true }); }

export async function listOrders(_req, res) { res.json(await adminService.getOrderList()); }
export async function updateOrderStatus(req, res) {
  res.json(await adminService.updateOrderStatus(req.params.id, req.body?.status));
}
export async function markCashOrderPaid(req, res) {
  res.json(await adminService.markCashOrderPaid(req.params.id));
}
export async function analytics(_req, res) { res.json(await adminService.getAnalytics()); }
