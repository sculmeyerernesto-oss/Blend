// backend/routes/auth.routes.js
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// Registro
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Faltan datos." });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Ese correo ya está registrado." });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashed,
      loyaltyStamps: 0,
      freeCoffees: 0,
    });

    return res.status(201).json({
      message: "Usuario registrado correctamente.",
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

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Faltan datos." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res
        .status(401)
        .json({ message: "Correo o contraseña incorrectos." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res
        .status(401)
        .json({ message: "Correo o contraseña incorrectos." });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      message: "Inicio de sesión correcto.",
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
