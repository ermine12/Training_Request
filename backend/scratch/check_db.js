const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    select: {
      user_id: true,
      first_name: true,
      last_name: true,
      email: true,
      profile_picture: true
    }
  });
  console.log("Database user records:");
  console.dir(users, { depth: null });
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
