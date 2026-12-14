import {
  EventType,
  LotStatus,
  Material,
  OrderStatus,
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
  {
    name: "Jordan Lee",
    email: "user3@ecowaste.test",
    password: "User1234!",
    role: Role.USER,
  },
] as const;

/**
 * Demo lots use remote placeholder images rather than committed photo files.
 * The seed is deterministic: the same lot always gets the same image.
 */
function demoPhoto(seed: string): string {
  return `https://picsum.photos/seed/ecowaste-${seed}/900/675`;
}

type DemoLot = {
  sellerEmail: string;
  material: Material;
  quantity: number;
  unit?: string;
  location: string;
  photoPath: string;
  // Status is derived from orders; lots start AVAILABLE and are updated.
};

const demoLots: DemoLot[] = [
  // Alex Rivera (user1) — seller
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 18.5,
    location: "Riverside collection point",
    photoPath: demoPhoto("plastic-riverside"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PAPER,
    quantity: 40,
    location: "Northside community hub",
    photoPath: demoPhoto("paper-northside"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.CARDBOARD,
    quantity: 22,
    location: "Old town bakery yard",
    photoPath: demoPhoto("cardboard-bakery"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.METAL,
    quantity: 65,
    location: "Harbor scrap dock",
    photoPath: demoPhoto("metal-harbor"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.GLASS,
    quantity: 30,
    location: "Greenfield bottle bank",
    photoPath: demoPhoto("glass-greenfield"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.OTHER,
    quantity: 12,
    location: "West end workshop",
    photoPath: demoPhoto("other-westend"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 8,
    location: "Central market loading bay",
    photoPath: demoPhoto("plastic-central-market"),
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PAPER,
    quantity: 55.5,
    location: "University recycling room",
    photoPath: demoPhoto("paper-university"),
  },
  // Sam Chen (user2) — seller
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.CARDBOARD,
    quantity: 75,
    location: "Market street warehouse",
    photoPath: demoPhoto("cardboard-market-street"),
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.METAL,
    quantity: 14,
    location: "East depot",
    photoPath: demoPhoto("metal-east-depot"),
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.GLASS,
    quantity: 48,
    location: "Riverside community centre",
    photoPath: demoPhoto("glass-riverside"),
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 27,
    location: "South park kiosk",
    photoPath: demoPhoto("plastic-south-park"),
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.PAPER,
    quantity: 9.5,
    location: "Library back entrance",
    photoPath: demoPhoto("paper-library"),
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.OTHER,
    quantity: 33,
    location: "Harbor workshop",
    photoPath: demoPhoto("other-harbor-workshop"),
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.METAL,
    quantity: 120,
    location: "Northside industrial estate",
    photoPath: demoPhoto("metal-northside"),
  },
];

// (sellerEmail, material, location) uniquely identifies a seeded lot.
type DemoOrder = {
  lotKey: { sellerEmail: string; material: Material; location: string };
  buyerEmail: string;
  status: "COMPLETED" | "PENDING";
};

const demoOrders: DemoOrder[] = [
  // Completed handover: Sam buys Alex's plastic lot at Riverside
  {
    lotKey: {
      sellerEmail: "user1@ecowaste.test",
      material: Material.PLASTIC,
      location: "Central market loading bay",
    },
    buyerEmail: "user2@ecowaste.test",
    status: "COMPLETED",
  },
  // Pending order: Jordan reserves Alex's glass lot
  {
    lotKey: {
      sellerEmail: "user1@ecowaste.test",
      material: Material.OTHER,
      location: "West end workshop",
    },
    buyerEmail: "user3@ecowaste.test",
    status: "PENDING",
  },
  // Pending order: Jordan reserves Sam's metal lot
  {
    lotKey: {
      sellerEmail: "user2@ecowaste.test",
      material: Material.METAL,
      location: "East depot",
    },
    buyerEmail: "user3@ecowaste.test",
    status: "PENDING",
  },
];

function materialLabel(material: Material): string {
  const labels: Record<Material, string> = {
    PLASTIC: "Plastic",
    PAPER: "Paper",
    CARDBOARD: "Cardboard",
    METAL: "Metal",
    GLASS: "Glass",
    OTHER: "Other",
  };
  return labels[material];
}

async function main() {
  const userIdByEmail = new Map<string, number>();
  const userNameByEmail = new Map<string, string>();

  // ── Users ────────────────────────────────────────────────────────────────
  for (const account of demoUsers) {
    const passwordHash = await hash(account.password, 10);

    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: { name: account.name, passwordHash, role: account.role, isActive: true },
      create: { name: account.name, email: account.email, passwordHash, role: account.role },
    });

    userIdByEmail.set(account.email, user.id);
    userNameByEmail.set(account.email, account.name);
    console.log(`seeded ${account.role.toLowerCase()}: ${account.email}`);
  }

  // ── Lots (all AVAILABLE initially; orders update status below) ───────────
  let createdLots = 0;
  let existingLots = 0;
  const lotIdByKey = new Map<string, number>();

  for (const lot of demoLots) {
    const sellerId = userIdByEmail.get(lot.sellerEmail)!;

    const existing = await prisma.lot.findFirst({
      where: { sellerId, material: lot.material, location: lot.location },
      select: { id: true },
    });

    let lotId: number;

    if (existing) {
      lotId = existing.id;
      existingLots++;

      // Refresh demo links without overriding real uploads saved by users.
      await prisma.lot.updateMany({
        where: {
          id: lotId,
          OR: [
            { photoPath: null },
            { photoPath: { startsWith: "https://picsum.photos/" } },
          ],
        },
        data: { photoPath: lot.photoPath },
      });
    } else {
      const created = await prisma.lot.create({
        data: {
          sellerId,
          material: lot.material,
          quantity: lot.quantity,
          unit: lot.unit ?? "kg",
          location: lot.location,
          photoPath: lot.photoPath,
          status: LotStatus.AVAILABLE,
        },
      });
      lotId = created.id;
      createdLots++;

      // Log the creation events (LOT_CREATED + LABEL_SET_MANUALLY)
      await prisma.lotEvent.createMany({
        data: [
          {
            lotId,
            type: EventType.LOT_CREATED,
            actorId: sellerId,
            note: `Listed ${lot.quantity} ${lot.unit ?? "kg"} of ${materialLabel(lot.material)} at ${lot.location}.`,
          },
          {
            lotId,
            type: EventType.LABEL_SET_MANUALLY,
            actorId: sellerId,
            note: `Material set manually to ${materialLabel(lot.material)}.`,
          },
        ],
      });
    }

    const key = `${lot.sellerEmail}|${lot.material}|${lot.location}`;
    lotIdByKey.set(key, lotId);
  }

  console.log(
    `seeded lots: ${createdLots} created, ${existingLots} already present (${demoLots.length} total)`,
  );

  // ── Orders ────────────────────────────────────────────────────────────────
  let createdOrders = 0;
  let existingOrders = 0;

  for (const demo of demoOrders) {
    const { lotKey, buyerEmail, status } = demo;
    const key = `${lotKey.sellerEmail}|${lotKey.material}|${lotKey.location}`;
    const lotId = lotIdByKey.get(key);
    const buyerId = userIdByEmail.get(buyerEmail);
    const buyerName = userNameByEmail.get(buyerEmail)!;
    const sellerName = userNameByEmail.get(lotKey.sellerEmail)!;

    if (!lotId || !buyerId) {
      console.warn(`skipping order: lot or buyer not found for ${key}`);
      continue;
    }

    const existing = await prisma.order.findFirst({
      where: { lotId, buyerId },
      select: { id: true },
    });

    if (existing) {
      existingOrders++;
      continue;
    }

    if (status === "COMPLETED") {
      const completedAt = new Date();
      completedAt.setHours(completedAt.getHours() - 2);

      await prisma.$transaction(async (tx) => {
        // Transition lot to SOLD
        await tx.lot.update({ where: { id: lotId }, data: { status: LotStatus.SOLD } });

        const order = await tx.order.create({
          data: { lotId, buyerId, status: OrderStatus.COMPLETED, completedAt },
        });

        await tx.lotEvent.createMany({
          data: [
            {
              lotId,
              type: EventType.ORDER_PLACED,
              actorId: buyerId,
              note: `Order placed by ${buyerName}.`,
            },
            {
              lotId,
              type: EventType.HANDOVER_CONFIRMED,
              actorId: userIdByEmail.get(lotKey.sellerEmail)!,
              note: `Handover confirmed by ${sellerName}.`,
            },
          ],
        });

        return order;
      });
    } else {
      // PENDING
      await prisma.$transaction(async (tx) => {
        await tx.lot.update({ where: { id: lotId }, data: { status: LotStatus.RESERVED } });

        const order = await tx.order.create({
          data: { lotId, buyerId, status: OrderStatus.PENDING },
        });

        await tx.lotEvent.create({
          data: {
            lotId,
            type: EventType.ORDER_PLACED,
            actorId: buyerId,
            note: `Order placed by ${buyerName}.`,
          },
        });

        return order;
      });
    }

    createdOrders++;
  }

  console.log(
    `seeded orders: ${createdOrders} created, ${existingOrders} already present (${demoOrders.length} total)`,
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
