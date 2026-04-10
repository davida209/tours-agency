const express = require('express');
const router = express.Router();
const tours = require('../data/tours');

// Categorías permitidas
const VALID_CATEGORIES = ['arqueologia', 'naturaleza', 'aventura', 'cultura'];
const VALID_SORT = ['price_asc', 'price_desc', 'rating', 'name'];

// GET /api/tours — lista con filtros opcionales
router.get('/', (req, res) => {
  let result = [...tours];

  // Filtro por categoría (sanitizado)
  const { category, sort, featured } = req.query;

  if (category && VALID_CATEGORIES.includes(category)) {
    result = result.filter(t => t.category === category);
  }

  if (featured === 'true') {
    result = result.filter(t => t.featured === true);
  }

  // Ordenamiento (whitelist)
  if (sort && VALID_SORT.includes(sort)) {
    switch (sort) {
      case 'price_asc':  result.sort((a, b) => a.price - b.price); break;
      case 'price_desc': result.sort((a, b) => b.price - a.price); break;
      case 'rating':     result.sort((a, b) => b.rating - a.rating); break;
      case 'name':       result.sort((a, b) => a.name.localeCompare(b.name)); break;
    }
  }

  res.json({
    success: true,
    count: result.length,
    data: result.map(t => ({
      id: t.id,
      name: t.name,
      category: t.category,
      duration: t.duration,
      groupSize: t.groupSize,
      difficulty: t.difficulty,
      price: t.price,
      currency: t.currency,
      rating: t.rating,
      reviews: t.reviews,
      featured: t.featured,
      shortDesc: t.shortDesc,
      tags: t.tags,
    })),
  });
});

// GET /api/tours/:id — detalle de tour
router.get('/:id', (req, res) => {
  // Sanitizar ID: solo alfanumérico y guiones
  const id = req.params.id.replace(/[^a-z0-9-]/gi, '').toLowerCase();

  const tour = tours.find(t => t.id === id);

  if (!tour) {
    return res.status(404).json({
      success: false,
      message: 'Tour no encontrado.',
    });
  }

  res.json({ success: true, data: tour });
});

// GET /api/tours/category/list — obtiene las categorías disponibles
router.get('/category/list', (req, res) => {
  const categories = [...new Set(tours.map(t => t.category))];
  res.json({ success: true, data: categories });
});

module.exports = router;
