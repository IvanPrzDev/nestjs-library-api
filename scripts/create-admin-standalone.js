const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createAdminUser() {
  const databaseUrl = process.env.DATABASE_URL || process.env.MONGODB_URI;

  if (!databaseUrl) {
    console.error('Error: DATABASE_URL o MONGODB_URI no definidas en .env');
    return;
  }

  const client = new MongoClient(databaseUrl);

  try {
    await client.connect();

    const dbName = process.env.MONGO_INITDB_DATABASE || 'nestjs-library-api';
    const db = client.db(dbName);
    const usersCollection = db.collection('users');
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.log('ADMIN_EMAIL o ADMIN_PASSWORD no definidos');
      return;
    }

    const existingAdmin = await usersCollection.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log(`Admin ya existe: ${adminEmail}`);
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const adminUser = {
      email: adminEmail,
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await usersCollection.insertOne(adminUser);
    console.log(`Admin creado: ${adminEmail}`);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.close();
  }
}

createAdminUser();
