require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const Settings = require('../models/Settings');

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/restaurant_db');
  console.log('✅ Connected to MongoDB');
  await User.deleteMany({});
  await Product.deleteMany({});

  const users = [
    { name: 'مدير المطعم', email: process.env.ADMIN_EMAIL || 'admin@yourdomain.com', password: process.env.ADMIN_PASSWORD || 'Admin@2024!', role: 'admin', phone: process.env.ADMIN_PHONE || '01000000000' },
    { name: 'محمد الطيار', email: process.env.DRIVER_EMAIL || 'driver@yourdomain.com', password: process.env.DRIVER_PASSWORD || 'Driver@2024!', role: 'driver', phone: process.env.DRIVER_PHONE || '01111111111' }
  ];
  for (const u of users) { await User.create(u); console.log(`✅ [${u.role}]: ${u.email}`); }

  const products = [
    { name: 'برجر كلاسيك', description: 'برجر لحم مشوي', price: 65, category: 'برجر', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', available: true },
    { name: 'بيتزا مارجريتا', description: 'بيتزا بالجبن', price: 85, category: 'بيتزا', image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', available: true },
    { name: 'دجاج مقلي', description: 'دجاج مقرمش', price: 75, category: 'دجاج', image: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400', available: true },
    { name: 'شاورما دجاج', description: 'شاورما بالطحينة', price: 55, category: 'شاورما', image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400', available: true },
    { name: 'كشري مصري', description: 'الأكلة الشعبية', price: 35, category: 'مصري', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400', available: true },
    { name: 'سمك فيليه', description: 'سمك مشوي', price: 95, category: 'بحري', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400', available: true },
    { name: 'سلطة سيزر', description: 'سلطة طازجة', price: 45, category: 'سلطات', image: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400', available: true },
    { name: 'عصير برتقال', description: 'طازج 100%', price: 25, category: 'مشروبات', image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400', available: true },
  ];
  await Product.insertMany(products);

  const defaults = [
    { key: 'delivery_fee',            value: 15,             label: 'سعر التوصيل (ج.م)' },
    { key: 'restaurant_name',         value: 'الخديوي', label: 'اسم المطعم' },
    { key: 'restaurant_phone',        value: '01000000000',  label: 'رقم هاتف المطعم' },
    { key: 'restaurant_address',      value: 'القاهرة، مصر',label: 'عنوان المطعم' },
    { key: 'print_copies',            value: 2,              label: 'عدد نسخ الطباعة' },
    { key: 'auto_assign_driver',      value: true,           label: 'تعيين طيار تلقائياً' },
    { key: 'require_phone_google',    value: true,           label: 'إلزامية رقم الهاتف عند الدخول بجوجل' },
    { key: 'delivery_timeout_minutes',value: 5,              label: 'وقت انتظار الطيار قبل التحويل (دقائق)' },
  ];
  for (const s of defaults) await Settings.findOneAndUpdate({ key: s.key }, s, { upsert: true, new: true });

  console.log('\n🎉 Database ready!');
  users.forEach(u => console.log(`  ${u.role}: ${u.email} / ${u.password}`));
  process.exit(0);
};
seed().catch(err => { console.error('❌', err.message); process.exit(1); });
