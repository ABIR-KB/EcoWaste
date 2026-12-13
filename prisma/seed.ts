import { PrismaClient, Role } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const demoUsers = [
  {
    name: "Officer Dana Brooks",
    email: "officer@ecowaste.test",
    password: "Officer123!",
    role: Role.OFFICER,
  },
  {
    name: "Alex Rivera",
    email: "user1@ecowaste.test",
    password: "User1234!",
    role: Role.USER,
  },
  {
    name: "Sam Chen",
    email: "user2@ecowaste.test",
    password: "User1234!",
    role: Role.USER,
  },
] as const;

async function main() {
  for (const account of demoUsers) {
    const passwordHash = await hash(account.password, 10);

    await prisma.user.upsert({
      where: { email: account.email },
      update: {
        name: account.name,
        passwordHash,
        role: account.role,
        isActive: true,
      },
      create: {
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
      },
    });

    console.log(`seeded ${account.role.toLowerCase()}: ${account.email}`);
  }

  console.log("Demo passwords: Officer123! (officer), User1234! (users)");
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
