// backend/routes/orders.routes.js
import express from "express";
import Order from "../models/Order.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// GET /api/orders/health
router.get("/health", (_req, res) => {
  res.json({ ok: true, message: "Orders API OK" });
});

// POST /api/orders
router.post("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { items, total, paymentMethod } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "No hay items en el pedido." });
    }

    const order = await Order.create({
      user: userId,
      items: items.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        qty: i.qty,
      })),
      total,
      paymentMethod: paymentMethod || "efectivo",
      status: "pagado",
    });

    // ==============================
    //   LÓGICA DE FIDELIZACIÓN
    //   1 pedido = 1 sello
    //   10 sellos = 1 café gratis
    // ==============================
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado." });
    }

    user.loyaltyStamps = (user.loyaltyStamps ?? 0) + 1;

    while (user.loyaltyStamps >= 10) {
      user.loyaltyStamps -= 10;
      user.freeCoffees = (user.freeCoffees ?? 0) + 1;
    }

    await user.save();

    return res.status(201).json({
      message: "Pedido creado correctamente.",
      order,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        loyaltyStamps: user.loyaltyStamps,
        freeCoffees: user.freeCoffees,
      },
    });
  } catch (err) {
    console.error("Error al crear el pedido:", err);
    return res.status(500).json({ message: "Error al crear el pedido" });
  }
});

export default router;
