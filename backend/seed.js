const pool = require('./config/db');

const catalog = {
  Food: {
    baseNames: [
      'Paneer Tikka Pizza', 'Hyderabadi Veg Biryani', 'Butter Paneer Bowl', 'Crispy Masala Dosa',
      'Tandoori Momos Platter', 'Peri Peri Veg Burger', 'Creamy Alfredo Pasta', 'Chole Bhature Combo',
      'Classic Margherita Pizza', 'Grilled Cheese Sandwich', 'Dal Makhani & Naan', 'Hakka Noodles Bowl',
      'Belgian Chocolate Waffle', 'Cold Brew Coffee Bottle', 'Mango Thick Shake', 'Rajma Chawal Bowl',
      'Veg Club Sandwich', 'Penne Arrabbiata Pasta', 'Pav Bhaji Express', 'Aloo Paratha Meal'
    ],
    variants: ['Regular', 'Chef Special', 'Cheese Burst', 'Spicy Edition', 'Family Pack'],
    minPrice: 119,
    maxPrice: 549,
    images: [
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600',
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600',
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600'
    ],
    desc: 'Freshly prepared gourmet meal delivered piping hot in 10 minutes with hygienic packaging.'
  },
  Snacks: {
    baseNames: [
      'Peri Peri Potato Chips', 'Cheesy Jalapeno Nachos', 'Roasted Foxnuts (Makhana)', 'Aloo Bhujia Namkeen',
      'Dark Chocolate Protein Bar', 'Caramel Butter Popcorn', 'Salted Roasted Almonds', 'Masala Peanuts Pack',
      'Choco Chip Cookies', 'Sriracha Corn Puffs', 'Trail Mix Dry Fruits', 'Baked Multigrain Crisps',
      'Classic Salted Kettle Chips', 'Peanut Butter Energy Bites', 'Mint Lime Banana Chips', 'Crunchy Pretzel Twists',
      'Cheese Balls Tub', 'Spiced Khakhra Pack', 'Honey Roasted Cashews', 'Wafer Rolls Hazelnut'
    ],
    variants: ['Pocket Pack', 'Party Pack', 'Value Pack', 'Crunchy Max', 'Zero Trans-Fat'],
    minPrice: 39,
    maxPrice: 349,
    images: [
      'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600',
      'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=600',
      'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=600',
      'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600',
      'https://images.unsplash.com/photo-1511381939415-e44015466834?w=600'
    ],
    desc: 'Crispy, fresh, and sealed for maximum crunch — perfect companion for late-night coding or movie marathons.'
  },
  Electronics: {
    baseNames: [
      'Wireless ANC Headphones', 'Mechanical RGB Keyboard', 'TWS Bluetooth Earbuds', 'Ergonomic Gaming Mouse',
      '20000mAh Fast Power Bank', 'Portable Bluetooth Speaker', '1080p HD Pro Webcam', '7-in-1 USB-C Hub',
      '1TB Portable NVMe SSD', 'Smart Fitness Watch Pro', 'GaN 65W Fast Charger', 'Noise-Cancelling Neckband',
      'RGB Desk Light Bar', 'Condenser Studio Mic', 'Wireless Charging Pad', 'Braided Type-C Cable',
      'Smart Wi-Fi LED Bulb', 'Mini Projector HD', 'Bluetooth Soundbar', 'Laptop Cooling Pad'
    ],
    variants: ['Pro', 'Ultra', 'Lite', 'Max Edition', 'Gen 2'],
    minPrice: 499,
    maxPrice: 7999,
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
      'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=600',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600',
      'https://images.unsplash.com/photo-1527814050087-3793815479db?w=600'
    ],
    desc: 'High-performance gadget engineered for durability, fast connectivity, and everyday reliability with 1-year warranty.'
  },
  Fashion: {
    baseNames: [
      'Oversized Cotton Hoodie', 'Matte Black Fleece Hoodie', 'Cyber Streetwear Hoodie', 'Zip-Up Athletic Hoodie',
      'Acid Wash Pullover Hoodie', 'Minimalist Pastel Hoodie', 'Heavyweight 380GSM Hoodie', 'Colorblock Campus Hoodie',
      'Graphic Backprint Hoodie', 'Sherpa Lined Winter Hoodie', 'Drop-Shoulder Tech Hoodie', 'Varsity Crewneck Sweatshirt',
      'Relaxed Fit Cargo Joggers', 'Heavyweight Oversized Tee', 'Classic Denim Jacket', 'Puffer Winter Vest',
      'Athleisure Track Jacket', 'Ribbed Knit Sweater', 'Urban Windbreaker Jacket', 'Essential Cotton Polo'
    ],
    variants: ['Jet Black', 'Ash Grey', 'Cyber Blue', 'Olive Green', 'Off-White'],
    minPrice: 699,
    maxPrice: 2999,
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600',
      'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=600',
      'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=600',
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600',
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600'
    ],
    desc: 'Premium breathable cotton-blend fabric with ultra-soft inner fleece and modern relaxed streetwear fit.'
  },
  Accessories: {
    baseNames: [
      'Minimalist Leather Backpack', 'Waterproof Laptop Sleeve', 'Polarized Aviator Sunglasses', 'RFID Blocking Leather Wallet',
      'Insulated Steel Flask 1L', 'Extended Vegan Leather Desk Mat', 'Magnetic MagSafe Phone Case', 'Adjustable Aluminum Laptop Stand',
      'Travel Tech Organizer Pouch', 'Classic Baseball Cap', 'Braided Nylon Watch Strap', 'Ceramic Matte Coffee Mug',
      'Anti-Theft Sling Bag', 'Blue-Light Blocking Glasses', 'Minimalist Keychain Organizer', 'Microfiber Cleaning Kit',
      'Gym Duffel Bag', 'Foldable Phone Tripod', 'Canvas Tote Bag', 'Silicone Earbuds Case'
    ],
    variants: ['Classic', 'Executive', 'Compact', 'Matte Finish', 'Limited Edition'],
    minPrice: 199,
    maxPrice: 2499,
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600',
      'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600',
      'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600',
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600'
    ],
    desc: 'Thoughtfully crafted everyday carry accessory combining sleek aesthetics with rugged practicality.'
  },
  Medical: {
    baseNames: [
      'Durex Extra Thin Condoms', 'Manforce Dotted Condoms', 'i-Pill Emergency Contraceptive', 'Unwanted-72 Tablet',
      'Dolo 650 Paracetamol Strip', 'Crocin Advance Pain Relief', 'Digene Antacid Gel', 'Electral ORS Hydration Pack',
      'Hansaplast Waterproof Band-Aids', 'Cotton Crepe Bandage Roll', 'Dettol Antiseptic Liquid', 'Betadine First-Aid Ointment',
      'Volini Pain Relief Spray', 'Moov Fast Relief Cream', 'Vicks VapoRub Balm', 'Strepsils Sore Throat Lozenges',
      'Digital Fever Thermometer', 'Pulse Oximeter Fingertip', 'Sterile Gauze & Cotton Kit', 'Instant Hand Sanitizer Gel'
    ],
    variants: ['Pack of 1', 'Pack of 3', 'Family Pack', 'Travel Size', 'Discreet Pack'],
    minPrice: 45,
    maxPrice: 1299,
    images: [
      'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600',
      'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?w=600',
      'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600',
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600',
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=600'
    ],
    desc: '100% genuine pharmacy & wellness essential delivered in 10 minutes with sealed, discreet packaging.'
  }
};

async function seedProducts() {
  try {
    console.log('Clearing old products...');
    await pool.query('TRUNCATE TABLE products RESTART IDENTITY');

    const values = [];
    const placeholders = [];
    let paramIndex = 1;

    for (const [category, config] of Object.entries(catalog)) {
      config.baseNames.forEach((baseName, i) => {
        config.variants.forEach((variant, j) => {
          const name = `${baseName} — ${variant}`;
          const price = Math.floor(
            config.minPrice + ((i * 37 + j * 53) % (config.maxPrice - config.minPrice))
          );
          const image = config.images[(i + j) % config.images.length];
          const stock = 15 + ((i * 7 + j * 11) % 60);

          values.push(name, config.desc, price, category, image, stock);
          placeholders.push(
            `($${paramIndex}, $${paramIndex + 1}, $${paramIndex + 2}, $${paramIndex + 3}, $${paramIndex + 4}, $${paramIndex + 5})`
          );
          paramIndex += 6;
        });
      });
    }

    const query = `
      INSERT INTO products (name, description, price, category, image_url, stock)
      VALUES ${placeholders.join(', ')};
    `;

    await pool.query(query, values);
    console.log(`✅ Successfully seeded ${placeholders.length} products into PostgreSQL!`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seedProducts();