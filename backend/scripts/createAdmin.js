require('dotenv').config();

const readline = require('readline');
const mongoose = require('mongoose');

const connectDB = require('../config/db');
const User = require('../models/User');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (text) => {
  return new Promise((resolve) => {
    rl.question(text, resolve);
  });
};

const createAdmin = async () => {
  try {
    console.log('\n======================================');
    console.log('       CyberSense Admin Setup');
    console.log('======================================\n');

    await connectDB();

    const name = (await question('Administrator name: ')).trim();
    const email = (await question('Administrator email: ')).trim().toLowerCase();
    const password = await question('Administrator password: ');

    if (!name || !email || !password) {
      console.log('\nERROR: All fields are required.');
      rl.close();
      process.exit(1);
    }

    if (password.length < 6) {
      console.log('\nERROR: Password must contain at least 6 characters.');
      rl.close();
      process.exit(1);
    }

    let user = await User.findOne({ email });

    if (user) {
      user.name = name;
      user.password = password;
      user.role = 'admin';

      await user.save();

      console.log('\nExisting account converted to administrator.');
    } else {
      user = await User.create({
        name,
        email,
        password,
        role: 'admin'
      });

      console.log('\nAdministrator account created successfully.');
    }

    console.log('\n--------------------------------------');
    console.log('ADMIN ACCOUNT');
    console.log(`Name : ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role : ${user.role}`);
    console.log('--------------------------------------');

    console.log('\nYou can now log in through CyberSense.\n');

    await mongoose.connection.close();
    rl.close();

    process.exit(0);

  } catch (error) {
    console.error('\nAdmin setup failed:', error.message);

    try {
      await mongoose.connection.close();
    } catch {}

    rl.close();
    process.exit(1);
  }
};

createAdmin();