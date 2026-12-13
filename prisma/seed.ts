import {
  LotStatus,
  Material,
  PrismaClient,
  Role,
} from "@prisma/client";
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

type DemoLot = {
  sellerEmail: string;
  material: Material;
  quantity: number;
  unit?: string;
  location: string;
  status: LotStatus;
};

const demoLots: DemoLot[] = [
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 18.5,
    location: "Riverside collection point",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PAPER,
    quantity: 40,
    location: "Northside community hub",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.CARDBOARD,
    quantity: 22,
    location: "Old town bakery yard",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.METAL,
    quantity: 65,
    location: "Harbor scrap dock",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.GLASS,
    quantity: 30,
    location: "Greenfield bottle bank",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.OTHER,
    quantity: 12,
    location: "West end workshop",
    status: LotStatus.RESERVED,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 8,
    location: "Central market loading bay",
    status: LotStatus.SOLD,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PAPER,
    quantity: 55.5,
    location: "University recycling room",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.CARDBOARD,
    quantity: 75,
    location: "Market street warehouse",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.METAL,
    quantity: 14,
    location: "East depot",
    status: LotStatus.RESERVED,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.GLASS,
    quantity: 48,
    location: "Riverside community centre",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 27,
    location: "South park kiosk",
    status: LotStatus.SOLD,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.PAPER,
    quantity: 9.5,
    location: "Library back entrance",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.OTHER,
    quantity: 33,
    location: "Harbor workshop",
    status: LotStatus.AVAILABLE,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.METAL,
    quantity: 120,
    location: "Northside industrial estate",
    status: LotStatus.AVAILABLE,
  },
];

async function main() {
  const userIdByEmail = new Map<string, number>();

  for (const account of demoUsers) {
    const passwordHash = await hash(account.password, 10);

    const user = await prisma.user.upsert({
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

    userIdByEmail.set(account.email, user.id);
    console.log(`seeded ${account.role.toLowerCase()}: ${account.email}`);
  }

  let createdLots = 0;
  let existingLots = 0;

  for (const lot of demoLots) {
    const sellerId = userIdByEmail.get(lot.sellerEmail);

    if (!sellerId) {
      throw new Error(`Seed seller not found: ${lot.sellerEmail}`);
    }

    const existing = await prisma.lot.findFirst({
      where: {
        sellerId,
        material: lot.material,
        location: lot.location,
      },
      select: { id: true },
    });

    if (existing) {
      existingLots += 1;
      continue;
    }

    await prisma.lot.create({
      data: {
        sellerId,
        material: lot.material,
        quantity: lot.quantity,
        unit: lot.unit ?? "kg",
        location: lot.location,
        status: lot.status,
      },
    });

    createdLots += 1;
  }

  console.log(
    `seeded lots: ${createdLots} created, ${existingLots} already present (${demoLots.length} total)`,
  );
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
