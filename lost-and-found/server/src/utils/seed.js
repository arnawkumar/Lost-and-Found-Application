import bcrypt from 'bcryptjs';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Item from '../models/Item.js';

export const DEFAULT_CATEGORIES = [
  { name: 'Mobile Phones', slug: 'mobile-phones', icon: 'Smartphone', description: 'Smartphones, feature phones & chargers', order: 1 },
  { name: 'Laptops', slug: 'laptops', icon: 'Laptop', description: 'Laptops, tablets & accessories', order: 2 },
  { name: 'Wallets', slug: 'wallets', icon: 'Wallet', description: 'Wallets, purses & cardholders', order: 3 },
  { name: 'Bags', slug: 'bags', icon: 'Briefcase', description: 'Backpacks, handbags & luggage', order: 4 },
  { name: 'Documents', slug: 'documents', icon: 'FileText', description: 'IDs, passports, certificates & folders', order: 5 },
  { name: 'Keys', slug: 'keys', icon: 'KeyRound', description: 'House keys, car fobs & keychains', order: 6 },
  { name: 'Watches', slug: 'watches', icon: 'Watch', description: 'Smartwatches & analog wristwatches', order: 7 },
  { name: 'Jewellery', slug: 'jewellery', icon: 'Gem', description: 'Rings, necklaces, bracelets & earrings', order: 8 },
  { name: 'Clothing', slug: 'clothing', icon: 'Shirt', description: 'Jackets, eyewear, hats & apparel', order: 9 },
  { name: 'Other', slug: 'other', icon: 'Package', description: 'Umbrellas, cameras, books & more', order: 10 },
];

export async function ensureDefaultCategories() {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
  }
}

export async function seedSampleDataIfEmpty() {
  await ensureDefaultCategories();

  const userCount = await User.countDocuments();
  if (userCount > 0) return;

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const adminPasswordHash = await bcrypt.hash(
    process.env.ADMIN_PASSWORD || 'Password123!',
    10
  );

  const [adminUser, maya, arjun] = await User.create([
    {
      name: 'Platform Admin',
      email: process.env.ADMIN_EMAIL || 'admin@lostandfound.app',
      passwordHash: adminPasswordHash,
      role: 'admin',
      profileImage: 'https://api.dicebear.com/9.x/initials/svg?seed=PA&backgroundColor=4f46e5',
      bio: 'Community safety & moderation lead for Lost & Found.',
    },
    {
      name: 'Maya Lin',
      email: 'maya.lin@gmail.com',
      passwordHash,
      role: 'user',
      profileImage: 'https://api.dicebear.com/9.x/initials/svg?seed=ML&backgroundColor=0ea5e9',
      bio: 'Daily commuter & helpful neighbor.',
    },
    {
      name: 'Arjun Mehta',
      email: 'arjun.mehta@gmail.com',
      passwordHash,
      role: 'user',
      profileImage: 'https://api.dicebear.com/9.x/initials/svg?seed=AM&backgroundColor=10b981',
      bio: 'University student helping reunite campus items.',
    },
  ]);

  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  await Item.create([
    {
      userId: maya._id,
      type: 'lost',
      itemName: 'iPhone 15 Pro (Natural Titanium)',
      category: 'Mobile Phones',
      description: 'Lost near the central metro ticket counter during morning rush hour. Has a matte olive green MagSafe case.',
      imageUrl: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(1),
      location: 'Central Metro Station, Gate B',
      additionalDetails: 'Lock screen shows a golden retriever puppy. Slight scratch on bottom corner of case.',
      contactPreference: 'In-App Messaging',
      status: 'active',
    },
    {
      userId: arjun._id,
      type: 'found',
      itemName: 'Brown Leather Bifold Wallet',
      category: 'Wallets',
      description: 'Found on a bench outside the City Public Library main entrance. Turned in safely and waiting for owner verification.',
      imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(1),
      location: 'City Public Library Plaza',
      additionalDetails: 'Contains transit pass and gym card. Please message with full name on ID to verify.',
      contactPreference: 'In-App Messaging',
      status: 'active',
    },
    {
      userId: maya._id,
      type: 'lost',
      itemName: 'MacBook Air M2 13-inch in Sleeve',
      category: 'Laptops',
      description: 'Left inside a grey felt laptop sleeve at Bluebird Roasters Café second floor table.',
      imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(2),
      location: 'Bluebird Roasters Café, Downtown',
      additionalDetails: 'Midnight blue finish, small NASA sticker near the hinge.',
      contactPreference: 'In-App Messaging (Urgent Alerts)',
      status: 'active',
    },
    {
      userId: arjun._id,
      type: 'found',
      itemName: 'Silver Chronograph Wristwatch',
      category: 'Watches',
      description: 'Found near the Westside Sports Complex locker room sink around 6:30 PM.',
      imageUrl: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(3),
      location: 'Westside Sports Complex',
      additionalDetails: 'Dark blue dial with stainless steel strap. Please share brand/engraving details when reaching out.',
      contactPreference: 'Verified Handover Only',
      status: 'active',
    },
    {
      userId: maya._id,
      type: 'found',
      itemName: 'Car Key Fob with Brass Keychain',
      category: 'Keys',
      description: 'Picked up near the Riverside Park walking trail parking lot.',
      imageUrl: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(4),
      location: 'Riverside Park North Lot',
      additionalDetails: 'Includes two house keys and a small leather tag.',
      contactPreference: 'In-App Messaging',
      status: 'reunited',
      reunitedAt: daysAgo(2),
    },
    {
      userId: arjun._id,
      type: 'lost',
      itemName: 'Canvas Travel Backpack (Navy)',
      category: 'Bags',
      description: 'Misplaced on the Route 42 Express Bus heading north. Contains notebooks and a water bottle.',
      imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(5),
      location: 'Route 42 Bus — Oak Street Stop',
      additionalDetails: 'Has an enamel mountain pin on the front pocket.',
      contactPreference: 'In-App Messaging',
      status: 'active',
    },
    {
      userId: maya._id,
      type: 'found',
      itemName: 'University Transcripts & Folder',
      category: 'Documents',
      description: 'Clear plastic document sleeve found at the Civic Center shuttle bay.',
      imageUrl: 'https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(6),
      location: 'Civic Center Shuttle Bay',
      additionalDetails: 'Message with your name and university department for safe pickup.',
      contactPreference: 'Verified Handover Only',
      status: 'reunited',
      reunitedAt: daysAgo(3),
    },
    {
      userId: arjun._id,
      type: 'lost',
      itemName: 'Gold Pendant Necklace',
      category: 'Jewellery',
      description: 'Clasp came loose while walking through Botanical Gardens Rose Pavilion.',
      imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80',
      date: daysAgo(7),
      location: 'Botanical Gardens Rose Pavilion',
      additionalDetails: 'Delicate chain with a tiny crescent moon charm.',
      contactPreference: 'In-App Messaging',
      status: 'active',
    },
  ]);

  console.log('Seeded default categories, demo users, and sample items.');
}
