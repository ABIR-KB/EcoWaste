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
 * Demo lots use material-specific images hotlinked from Wikimedia Commons
 * instead of committed photo files. Sources and licenses: docs/PHOTO_CREDITS.md.
 */
const DEMO_PHOTOS = {
  plasticBales:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Bales_of_PET_bottles_closeup.jpg/960px-Bales_of_PET_bottles_closeup.jpg",
  plasticBottles:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Plastic_bottles_for_recycling.jpg/960px-Plastic_bottles_for_recycling.jpg",
  bottleCap:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Recycle_bottle_cap.jpg/960px-Recycle_bottle_cap.jpg",
  paperBundles:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/20080826_Waste_Paper.jpg/960px-20080826_Waste_Paper.jpg",
  paperBales:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Paper_recycling_in_Ponte_a_Serraglio.JPG/960px-Paper_recycling_in_Ponte_a_Serraglio.JPG",
  paperCollection:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Paper_recycling_in_Sweden_2020.jpg/960px-Paper_recycling_in_Sweden_2020.jpg",
  cardboardRecycle:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Letter_Blocks_Spelling_%27Recycle%27_with_Cardboard_Packaging.jpg/960px-Letter_Blocks_Spelling_%27Recycle%27_with_Cardboard_Packaging.jpg",
  cardboardFlattened:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Jerusalem_Khaim_Valero_square_flattened_cardboard_boxes.jpg/960px-Jerusalem_Khaim_Valero_square_flattened_cardboard_boxes.jpg",
  scrapMetalCrane:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Scrap_Metal_%28Eugene%2C_Oregon%29.jpg/960px-Scrap_Metal_%28Eugene%2C_Oregon%29.jpg",
  scrapMetalFacility:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Scrap_metal_recycling_-_geograph.org.uk_-_2931357.jpg/960px-Scrap_metal_recycling_-_geograph.org.uk_-_2931357.jpg",
  scrapMetalYard:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Scrap_metal_recycling_facility_in_Longview%2C_Washington%27s_industrial_zone.jpg/960px-Scrap_metal_recycling_facility_in_Longview%2C_Washington%27s_industrial_zone.jpg",
  glassBanks:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Glass_bottles_next_to_glass_recycling_containers%2C_Hillegersberg%2C_Rotterdam_%282021%29_03.jpg/960px-Glass_bottles_next_to_glass_recycling_containers%2C_Hillegersberg%2C_Rotterdam_%282021%29_03.jpg",
  glassBottles:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Soju_bottles_in_a_glass_recycling_bin%2C_near_apartment_complex%2C_in_Korea.jpg/960px-Soju_bottles_in_a_glass_recycling_bin%2C_near_apartment_complex%2C_in_Korea.jpg",
  wasteBarrels:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Solid_waste_in_plastic_barrels.jpg/960px-Solid_waste_in_plastic_barrels.jpg",
  mixedRecycling:
    "https://upload.wikimedia.org/wikipedia/commons/9/9c/Yellow_bin_for_mixed_dry_recycling%2C_Cwmbran_-_geograph.org.uk_-_4762588.jpg",
} as const;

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
    photoPath: DEMO_PHOTOS.plasticBales,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PAPER,
    quantity: 40,
    location: "Northside community hub",
    photoPath: DEMO_PHOTOS.paperBundles,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.CARDBOARD,
    quantity: 22,
    location: "Old town bakery yard",
    photoPath: DEMO_PHOTOS.cardboardRecycle,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.METAL,
    quantity: 65,
    location: "Harbor scrap dock",
    photoPath: DEMO_PHOTOS.scrapMetalCrane,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.GLASS,
    quantity: 30,
    location: "Greenfield bottle bank",
    photoPath: DEMO_PHOTOS.glassBanks,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.OTHER,
    quantity: 12,
    location: "West end workshop",
    photoPath: DEMO_PHOTOS.wasteBarrels,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 8,
    location: "Central market loading bay",
    photoPath: DEMO_PHOTOS.plasticBottles,
  },
  {
    sellerEmail: "user1@ecowaste.test",
    material: Material.PAPER,
    quantity: 55.5,
    location: "University recycling room",
    photoPath: DEMO_PHOTOS.paperBales,
  },
  // Sam Chen (user2) — seller
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.CARDBOARD,
    quantity: 75,
    location: "Market street warehouse",
    photoPath: DEMO_PHOTOS.cardboardFlattened,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.METAL,
    quantity: 14,
    location: "East depot",
    photoPath: DEMO_PHOTOS.scrapMetalFacility,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.GLASS,
    quantity: 48,
    location: "Riverside community centre",
    photoPath: DEMO_PHOTOS.glassBottles,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.PLASTIC,
    quantity: 27,
    location: "South park kiosk",
    photoPath: DEMO_PHOTOS.bottleCap,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.PAPER,
    quantity: 9.5,
    location: "Library back entrance",
    photoPath: DEMO_PHOTOS.paperCollection,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.OTHER,
    quantity: 33,
    location: "Harbor workshop",
    photoPath: DEMO_PHOTOS.mixedRecycling,
  },
  {
    sellerEmail: "user2@ecowaste.test",
    material: Material.METAL,
    quantity: 120,
    location: "Northside industrial estate",
    photoPath: DEMO_PHOTOS.scrapMetalYard,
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
            { photoPath: { startsWith: "https://thumb.wikimedia.org/" } },
            { photoPath: { startsWith: "https://upload.wikimedia.org/" } },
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
