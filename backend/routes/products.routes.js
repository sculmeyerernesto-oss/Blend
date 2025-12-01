import express from 'express';
import Product from "../models/Product.js";


const router = express.Router();

// GET /api/products  (lista productos)
router.get('/', async (req, res) => {
  const products = await Product.find().sort({ category: 1, name: 1 });
  res.json(products);
});

// POST /api/products (para cargar menú inicial, luego puedes desactivar esto en prod)
router.post('/', async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: 'Error creando producto' });
  }
});

export default router;
