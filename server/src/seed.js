import connectDB from './config/db.js';
import User from './modules/users/user.model.js';
import Category from './modules/categories/category.model.js';

async function seedDatabase() {
  await connectDB();

  let admin = await User.findOne({ email: 'admin@erms.com' });
  if (!admin) {
    admin = await User.create({
      name: 'Business Admin',
      email: 'admin@erms.com',
      password: 'password123',
      role: 'admin',
      phone: '9876543210',
    });
    console.log('Created admin: admin@erms.com / password123');
  }

  const demoMembers = [
    { name: 'Priya Sharma', email: 'priya@erms.com', password: 'password123' },
    { name: 'Rahul Verma', email: 'rahul@erms.com', password: 'password123' },
  ];

  for (const item of demoMembers) {
    const exists = await User.findOne({ email: item.email });
    if (!exists) {
      await User.create({ ...item, role: 'team_member' });
      console.log(`Created member: ${item.email} / password123`);
    }
  }

  const defaultCategories = [
    { name: 'Festival Wear', description: 'Heavy ethnic, jhumka, chandbali, and festive earrings' },
    { name: 'Office Wear', description: 'Minimal studs, small hoops, and formal daily earrings' },
    { name: 'Casual Wear', description: 'Trendy everyday drops, oxidised, and lightweight designs' },
    { name: 'Bridal & Party', description: 'Statement kundan, polki, and stone-studded designs' },
  ];

  for (const cat of defaultCategories) {
    const exists = await Category.findOne({ name: cat.name });
    if (!exists) {
      await Category.create({ ...cat, createdBy: admin._id });
    }
  }

  console.log('Seed completed successfully');
  process.exit(0);
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
