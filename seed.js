const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create demo users
  const hashedPassword = await bcrypt.hash('password123', 12);

  const user1 = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      email: 'alice@example.com',
      username: 'alice',
      password: hashedPassword,
      bio: 'Love coding and coffee ☕',
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      username: 'bob',
      password: hashedPassword,
      bio: 'Full-stack developer 🚀',
    },
  });

  const user3 = await prisma.user.upsert({
    where: { email: 'charlie@example.com' },
    update: {},
    create: {
      email: 'charlie@example.com',
      username: 'charlie',
      password: hashedPassword,
      bio: 'UI/UX Designer passionate about great experiences',
    },
  });

  // Create demo posts
  const post1 = await prisma.post.create({
    data: {
      content: 'Just finished building a new React component! The feeling when everything clicks is amazing 🎉',
      authorId: user1.id,
    },
  });

  const post2 = await prisma.post.create({
    data: {
      content: 'Working on a new API design. REST vs GraphQL - what do you prefer and why?',
      authorId: user2.id,
    },
  });

  const post3 = await prisma.post.create({
    data: {
      content: 'Beautiful sunset today! Sometimes you need to step away from the screen and enjoy nature 🌅',
      authorId: user1.id,
    },
  });

  const post4 = await prisma.post.create({
    data: {
      content: 'Just discovered this amazing CSS trick for responsive design. The web keeps getting better!',
      authorId: user3.id,
    },
  });

  const post5 = await prisma.post.create({
    data: {
      content: 'Coffee count today: 4 ☕☕☕☕\nProductivity level: Maximum!',
      authorId: user2.id,
    },
  });

  // Create some demo messages
  await prisma.message.create({
    data: {
      content: 'Hey everyone! Welcome to the chat 👋',
      senderId: user1.id,
      roomId: 'general',
    },
  });

  await prisma.message.create({
    data: {
      content: 'Thanks Alice! Excited to be here',
      senderId: user2.id,
      roomId: 'general',
    },
  });

  await prisma.message.create({
    data: {
      content: 'This real-time chat is so smooth! Great work on the implementation',
      senderId: user3.id,
      roomId: 'general',
    },
  });

  await prisma.message.create({
    data: {
      content: 'Socket.io + Redis makes it really scalable',
      senderId: user1.id,
      roomId: 'general',
    },
  });

  // Add some likes
  await prisma.like.createMany({
    data: [
      { userId: user2.id, postId: post1.id },
      { userId: user3.id, postId: post1.id },
      { userId: user1.id, postId: post2.id },
      { userId: user3.id, postId: post4.id },
      { userId: user1.id, postId: post5.id },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Database seeded successfully!');
  console.log('Demo users created:');
  console.log('- alice@example.com (password: password123)');
  console.log('- bob@example.com (password: password123)');
  console.log('- charlie@example.com (password: password123)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });