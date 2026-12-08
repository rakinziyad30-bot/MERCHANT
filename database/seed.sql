-- MERCHANT Default Categories Seed
USE merchant_db;

INSERT INTO categories (name, slug, description, image_url)
VALUES
  ('Apparel', 'apparel', 'Minimalist everyday silhouettes and technical outerwear.', 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80'),
  ('Footwear', 'footwear', 'Architectural sneakers, leather boots, and studio mules.', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80'),
  ('Home & Objects', 'home-objects', 'Sculptural ceramics, tactile textiles, and desk objects.', 'https://images.unsplash.com/photo-1513519245088-029295025049?auto=format&fit=crop&w=900&q=80'),
  ('Audio & Tech', 'audio-tech', 'Precision industrial electronics and acoustic hardware.', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80'),
  ('Accessories', 'accessories', 'Carry goods, modular bags, and small leather essentials.', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80'),
  ('Wellness', 'wellness', 'Botanical skincare, incense, and mindful daily rituals.', 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=900&q=80')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  image_url = VALUES(image_url);
