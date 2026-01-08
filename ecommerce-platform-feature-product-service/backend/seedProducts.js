import pool from "./db.js";


const products = [
  {
    id: '1',
    name: 'Wireless Headphones',
    price: 79.99,
    description: 'Premium wireless headphones with noise cancellation and 30-hour battery life',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&h=500&fit=crop',
    stock: 15,
    rating: 4.5
  },
  {
    id: '2',
    name: 'Smart Watch',
    price: 199.99,
    description: 'Fitness tracking smartwatch with heart rate monitor and GPS',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&h=500&fit=crop',
    stock: 8,
    rating: 4.8
  },
  {
    id: '3',
    name: 'Laptop Backpack',
    price: 49.99,
    description: 'Durable laptop backpack with multiple compartments and USB charging port',
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&h=500&fit=crop',
    stock: 25,
    rating: 4.3
  },
  {
    id: '4',
    name: 'Mechanical Keyboard',
    price: 129.99,
    description: 'RGB mechanical gaming keyboard with customizable keys',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&h=500&fit=crop',
    stock: 12,
    rating: 4.7
  },
  {
    id: '5',
    name: 'Wireless Mouse',
    price: 39.99,
    description: 'Ergonomic wireless mouse with precision tracking',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500&h=500&fit=crop',
    stock: 30,
    rating: 4.4
  },
  {
    id: '6',
    name: 'Phone Case',
    price: 19.99,
    description: 'Protective phone case with shock absorption',
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=500&h=500&fit=crop',
    stock: 50,
    rating: 4.2
  },
  {
    id: '7',
    name: 'USB-C Hub',
    price: 59.99,
    description: 'Multi-port USB-C hub with HDMI and card reader',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=500&h=500&fit=crop',
    stock: 20,
    rating: 4.6
  },
  {
    id: '8',
    name: 'Desk Lamp',
    price: 34.99,
    description: 'LED desk lamp with adjustable brightness and color temperature',
    category: 'Home',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&h=500&fit=crop',
    stock: 18,
    rating: 4.5
  },
  {
    id: '9',
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with precision tracking',
    price: 59.99,
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=500&q=80',
    stock: 92,
    rating: 4.4
  },
  {
    id: '10',
    name: 'USB-C Hub',
    description: '7-in-1 USB-C hub with HDMI, USB 3.0, and SD card reader',
    price: 79.99,
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=500&q=80',
    stock: 64,
    rating: 4.5
  },
  {
    id: '11',
    name: 'Portable Charger',
    description: '20000mAh power bank with fast charging',
    price: 39.99,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=500&q=80',
    stock: 125,
    rating: 4.2
  },
  {
    id: '12',
    name: 'Webcam HD',
    description: '1080p webcam with built-in microphone',
    price: 89.99,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=500&q=80',
    stock: 41,
    rating: 4.4
  },
  {
    id: "13",
    name: "Casque Audio Premium",
    description: "Casque sans fil avec réduction de bruit active et son haute fidélité pour une expérience audio immersive.",
    price: 299.99,
    image: 'https://tse4.mm.bing.net/th/id/OIP.pYSP2cv-UoDZ3VJUMz1K0gHaEK?pid=Api&P=0&h=180',
    category: "Audio",
    stock: 15,
    rating: 4.4
  },
  {
    id: "14",
    name: "Montre Connectée Elite",
    description: "Montre intelligente élégante avec suivi fitness avancé, GPS intégré et autonomie de 7 jours.",
    price: 399.99,
    image: 'https://tse1.mm.bing.net/th/id/OIP.YFzZ4HertLwoUFJxB4tMXgHaD4?pid=Api&P=0&h=180',
    category: "Wearables",
    stock: 8,
    rating: 4.4
  },
  {
    id: "15",
    name: "Laptop Pro 15",
    description: "Ordinateur portable ultra-performant avec processeur dernière génération, 16GB RAM et écran haute résolution.",
    price: 1499.99,
    image: 'https://tse2.mm.bing.net/th/id/OIP.sm9Kg97PtRaffDriyZchWgHaEB?pid=Api&P=0&h=180',
    category: "Informatique",
    stock: 5,
    rating: 4.4
  },
  {
    id: "16",
    name: "Smartphone Flagship",
    description: "Smartphone haut de gamme avec triple caméra 108MP, écran AMOLED 120Hz et charge rapide 65W.",
    price: 899.99,
    image: 'https://images.hindustantimes.com/tech/img/2023/02/01/960x540/Untitled_design_-_2023-02-01T064342513_1675214281081_1675214281417_1675214281417.png',
    category: "Téléphonie",
    stock: 12,
    rating: 4.4
  },
  {
    id: "17",
    name: "Appareil Photo Professionnel",
    description: "Caméra professionnelle avec capteur plein format, stabilisation 5 axes et enregistrement vidéo 4K 60fps.",
    price: 2499.99,
    image: 'https://tse3.mm.bing.net/th/id/OIP.zv0dZU4h1Yrn8QB9kDxPWwHaEH?pid=Api&P=0&h=180',
    category: "Photo",
    stock: 3,
    rating: 4.4
  },
  {
    id: "18",
    name: "Clavier Mécanique RGB",
    description: "Clavier gaming mécanique avec switches personnalisables, rétroéclairage RGB et repose-poignet ergonomique.",
    price: 149.99,
    image: 'https://m.media-amazon.com/images/I/61e8B6OOtWL._AC_SL1500_.jpg',
    category: "Accessoires",
    stock: 20,
    rating: 4.4
  },
];

async function insertProducts() {
  try {
    const connection = await pool.getConnection();

    // Create tables if they don't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        category VARCHAR(100),
        stock INT DEFAULT 0,
        images JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(50) DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS order_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        status VARCHAR(50) NOT NULL,
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id)
      )
    `);

    console.log("✅ Tables created/verified successfully");
    connection.release();

    const query = `
      INSERT INTO products (id, name, description, price, images, category, stock)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
      name=VALUES(name),
      description=VALUES(description),
      price=VALUES(price),
      images=VALUES(images),
      category=VALUES(category),
      stock=VALUES(stock)
    `;

    for (const p of products) {
      await pool.query(query, [
        p.id,
        p.name,
        p.description,
        p.price,
        JSON.stringify([p.image]), // Convert single image to JSON array
        p.category,
        p.stock
      ]);
    }

    console.log("✅ All products inserted successfully!");
    process.exit();
  } catch (err) {
    console.error("❌ Error inserting products:", err);
    process.exit(1);
  }
}

insertProducts();
