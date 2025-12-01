// backend/routes/orders.routes.js
import express from "express";
import Order from "../models/Order.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Endpoint simple para probar
router.get("/health", (req, res) => {
  res.json({ ok: true, message: "Orders API OK" });
});

// Crear pedido y actualizar fidelización
router.post("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { items, total, paymentMethod } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "El pedido está vacío." });
    }

    if (!total || total <= 0) {
      return res.status(400).json({ message: "Total inválido." });
    }

    const validMethods = ["efectivo", "qr", "tarjeta"];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({ message: "Método de pago no válido." });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado." });
    }

    // Guardamos el pedido
    const order = new Order({
      user: user._id,
      items: items.map(i => ({
        id: i.id,
        name: i.name,
        price: i.price,
        qty: i.qty,
      })),
      total,
      paymentMethod,
      status: "pagado",
    });

    const savedOrder = await order.save();

    // ==============================
    //   LÓGICA DE FIDELIZACIÓN
    //   1 pedido = 1 sello
    //   10 sellos = 1 café gratis
    // ==============================
    const LOYALTY_TARGET = 10;

    user.loyaltyStamps = (user.loyaltyStamps ?? 0) + 1;

    if (user.loyaltyStamps >= LOYALTY_TARGET) {
      user.loyaltyStamps -= LOYALTY_TARGET;
      user.freeCoffees = (user.freeCoffees ?? 0) + 1;
    }

    await user.save();

    return res.status(201).json({
      message: "Pedido creado correctamente.",
      order: savedOrder,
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
