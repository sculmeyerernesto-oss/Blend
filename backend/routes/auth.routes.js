// backend/routes/auth.routes.js
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Faltan datos." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "El correo ya está registrado." });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
    });

    return res.status(201).json({
      message: "Usuario registrado con éxito.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        loyaltyStamps: user.loyaltyStamps ?? 0,
        freeCoffees: user.freeCoffees ?? 0,
      },
    });
  } catch (err) {
    console.error("Error en /register:", err);
    return res.status(500).json({ message: "Error en el servidor." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Faltan datos." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Credenciales inválidas." });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ message: "Credenciales inválidas." });
    }

    const payload = { id: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET || "super-secret", {
      expiresIn: "7d",
    });

    return res.json({
      message: "Login correcto.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        loyaltyStamps: user.loyaltyStamps ?? 0,
        freeCoffees: user.freeCoffees ?? 0,
      },
    });
  } catch (err) {
    console.error("Error en /login:", err);
    return res.status(500).json({ message: "Error en el servidor." });
  }
});

export default router;
