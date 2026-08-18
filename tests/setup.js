import mongoose from 'mongoose';

const TEST_DB = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_test';

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_DB);
  }
});

beforeEach(async () => {
  // Clean all collections before each test file runs fresh
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});
