import './config/env.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.model.js';

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to DB');

  const email = 'shaniyasharma17@gmail.com';   // 👈 change
  const newPassword = 'radhag4';            // 👈 change

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    console.log('❌ User not found');
    process.exit(1);
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save({ validateBeforeSave: false });

  console.log(`✅ Password reset for ${email}`);
  console.log(`   New password: ${newPassword}`);
  process.exit(0);
};

run();